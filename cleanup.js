const fs = require('fs');
const path = require('path');

// Files to clean
const targetFiles = [
  'frontend/src',
  'backend',
  'tools'
];

const arabicRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;

function cleanFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const cleanContent = content.replace(arabicRegex, '');
    
    if (content !== cleanContent) {
      // Create backup
      fs.writeFileSync(filePath + '.backup', content, 'utf8');
      // Write cleaned content
      fs.writeFileSync(filePath, cleanContent, 'utf8');
      console.log('Cleaned:', filePath);
      return true;
    }
  } catch (error) {
    console.error('Error processing:', filePath, error.message);
  }
  return false;
}

function walkDirectory(dir) {
  let cleanedCount = 0;
  
  try {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
        cleanedCount += walkDirectory(fullPath);
      } else if (stat.isFile()) {
        const ext = path.extname(item).toLowerCase();
        if (['.js', '.jsx', '.ts', '.tsx', '.json', '.html', '.css', '.md'].includes(ext)) {
          if (cleanFile(fullPath)) {
            cleanedCount++;
          }
        }
      }
    }
  } catch (error) {
    console.error('Error reading directory:', dir, error.message);
  }
  
  return cleanedCount;
}

console.log('Starting Arabic text cleanup...');

const rootDir = 'c:/Users/aboal/Desktop/irad project/irad-project-main';
const totalCleaned = walkDirectory(rootDir);

console.log(`Cleanup complete! Processed ${totalCleaned} files.`);
console.log('Backup files created with .backup extension');

// Also clean any terminal encoding issues by resetting console
process.stdout.write('\x1Bc'); // Clear screen
console.log('Project cleaned successfully!');