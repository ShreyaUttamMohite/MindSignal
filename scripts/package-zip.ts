import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';

const rootDir = process.cwd();
const zip = new JSZip();

const excludeList = [
  'node_modules',
  '.git',
  '.venv',
  'dist',
  '.next',
  '.aistudio',
  'mindsignal_modified_project.zip',
  'public/mindsignal_modified_project.zip',
  'mindsignal_full_project.zip',
  'public/mindsignal_full_project.zip',
  'public/assets/aistudio',
  'ml_service/.venv',
  'ml_service/__pycache__',
  'ml_service/artifacts/uvicorn.out.log',
  'ml_service/artifacts/uvicorn.err.log',
];

function shouldExclude(relPath: string): boolean {
  const normalized = relPath.replace(/\\/g, '/');
  for (const item of excludeList) {
    if (normalized === item || normalized.startsWith(item + '/')) {
      return true;
    }
  }
  return false;
}

function addFilesRecursively(dir: string, zipFolder: JSZip) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(rootDir, fullPath);

    if (shouldExclude(relPath)) continue;

    if (entry.isDirectory()) {
      const subFolder = zipFolder.folder(entry.name);
      if (subFolder) {
        addFilesRecursively(fullPath, subFolder);
      }
    } else if (entry.isFile()) {
      const content = fs.readFileSync(fullPath);
      zipFolder.file(entry.name, content);
    }
  }
}

async function main() {
  console.log('Packaging MindSignal project into ZIP archive...');
  addFilesRecursively(rootDir, zip);

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const rootZipPath = path.join(rootDir, 'mindsignal_modified_project.zip');
  fs.writeFileSync(rootZipPath, buffer);
  console.log(`Saved root ZIP: ${rootZipPath} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);

  const publicDir = path.join(rootDir, 'public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }
  const publicZipPath = path.join(publicDir, 'mindsignal_modified_project.zip');
  fs.writeFileSync(publicZipPath, buffer);
  console.log(`Saved public download ZIP: ${publicZipPath}`);
}

main().catch((err) => {
  console.error('Packaging error:', err);
  process.exit(1);
});
