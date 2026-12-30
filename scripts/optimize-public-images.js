import { copyFile, mkdir, mkdtemp, readdir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    source: { type: 'string', default: 'src/assets/img' },
    output: { type: 'string', default: 'public/assets/img' },
    watch: { type: 'boolean', default: false },
  },
});
const SOURCE_DIR = path.resolve(values.source);
const OUTPUT_DIR = path.resolve(values.output);
const WATCH_MODE = values.watch;
const WATCH_INTERVAL = 300;
const RASTER_EXTENSIONS = new Set(['.avif', '.jpeg', '.jpg', '.png', '.webp']);
const JPEG_OPTIONS = {
  chromaSubsampling: '4:4:4',
  progressive: true,
  quality: 92,
};

const loadFiles = async (dir = SOURCE_DIR) => {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    const files = await Promise.all(
      entries.map(async (entry) => {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
          return loadFiles(fullPath);
        }

        return fullPath;
      })
    );

    return files.flat().sort();
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }

    throw error;
  }
};

const optimizeRaster = async (sharp, inputPath, outputPath, extension) => {
  const image = sharp(inputPath, { animated: true });

  if (extension === '.png') {
    await image.png({ adaptiveFiltering: true, compressionLevel: 9 }).toFile(outputPath);
    return;
  }

  if (extension === '.jpg' || extension === '.jpeg') {
    await image.jpeg(JPEG_OPTIONS).toFile(outputPath);
    return;
  }

  if (extension === '.webp') {
    await image.webp({ quality: 85 }).toFile(outputPath);
    return;
  }

  if (extension === '.avif') {
    await image.avif({ quality: 60 }).toFile(outputPath);
  }
};

const buildImages = async () => {
  const files = await loadFiles();

  if (files.length === 0) {
    await rm(OUTPUT_DIR, { force: true, recursive: true });
    console.log(`Images skipped: no files in ${values.source}.`);
    return;
  }

  let sharp;

  try {
    ({ default: sharp } = await import('sharp'));
  } catch (error) {
    if (error.code === 'ERR_MODULE_NOT_FOUND') {
      console.error('Missing dependency: sharp. Run `pnpm install` before dev/build.');
      process.exit(1);
    }

    throw error;
  }

  await mkdir(path.dirname(OUTPUT_DIR), { recursive: true });
  const stagingDir = await mkdtemp(path.join(path.dirname(OUTPUT_DIR), '.css-build-'));
  const previousDir = `${stagingDir}-previous`;

  try {
    const results = await Promise.allSettled(
      files.map(async (inputPath) => {
        const relativePath = path.relative(SOURCE_DIR, inputPath);
        const outputPath = path.join(stagingDir, relativePath);
        const extension = path.extname(inputPath).toLowerCase();

        await mkdir(path.dirname(outputPath), { recursive: true });

        if (RASTER_EXTENSIONS.has(extension)) {
          await optimizeRaster(sharp, inputPath, outputPath, extension);
          const [input, output] = await Promise.all([stat(inputPath), stat(outputPath)]);

          if (output.size > input.size) {
            await copyFile(inputPath, outputPath);
          }
          return;
        }

        await copyFile(inputPath, outputPath);
      })
    );
    const failed = results.find((result) => result.status === 'rejected');

    if (failed) {
      throw failed.reason;
    }

    let hasPrevious = false;

    try {
      await rename(OUTPUT_DIR, previousDir);
      hasPrevious = true;
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }

    try {
      await rename(stagingDir, OUTPUT_DIR);
    } catch (error) {
      if (hasPrevious) {
        await rename(previousDir, OUTPUT_DIR);
      }

      throw error;
    }

    if (hasPrevious) {
      await rm(previousDir, { force: true, recursive: true });
    }
  } finally {
    await rm(stagingDir, { force: true, recursive: true });
  }

  console.log(`Images generated: ${values.output} (${files.length} files).`);
};

const getFilesSignature = async () => {
  const files = await loadFiles();
  const parts = await Promise.all(
    files.map(async (filePath) => {
      const { mtimeMs, size } = await stat(filePath);

      return `${path.relative(SOURCE_DIR, filePath)}:${size}:${mtimeMs}`;
    })
  );

  return parts.join('|');
};

const watchImages = async () => {
  let isBuilding = false;
  let hasPendingBuild = false;
  let lastSignature = '';

  const scheduleBuild = () => {
    if (isBuilding) {
      hasPendingBuild = true;
      return;
    }

    isBuilding = true;

    Promise.resolve()
      .then(async () => {
        await buildImages();
        lastSignature = await getFilesSignature();
      })
      .catch((error) => {
        console.error('CSS images build failed.');
        console.error(error);
      })
      .finally(() => {
        isBuilding = false;

        if (hasPendingBuild) {
          hasPendingBuild = false;
          scheduleBuild();
        }
      });
  };

  await buildImages();
  lastSignature = await getFilesSignature();

  const watcher = setInterval(async () => {
    try {
      const nextSignature = await getFilesSignature();

      if (nextSignature !== lastSignature) {
        scheduleBuild();
      }
    } catch (error) {
      console.error('CSS images watcher failed.');
      console.error(error);
    }
  }, WATCH_INTERVAL);

  const stopWatching = () => {
    clearInterval(watcher);
    process.exit(0);
  };

  process.on('SIGINT', stopWatching);
  process.on('SIGTERM', stopWatching);

  console.log(`Watching ${values.source} for image changes...`);
};

if (WATCH_MODE) {
  await watchImages();
} else {
  await buildImages();
}
