const fs = require('fs');
const files = ['dholai-admin.html', 'dholai-customer.html', 'dholai-staff.html'];
const injectContent = fs.readFileSync('injectDB.js', 'utf8');
const newDBMatch = injectContent.match(/const dbScript = `([\s\S]*?)`;/);
const newDB = newDBMatch[1].trim();

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  // Find the exact block we want to replace
  const startIdx = content.indexOf('const DB = {');
  if(startIdx !== -1) {
      let endIdx = content.indexOf('})();', startIdx);
      const windowDbIdx = content.indexOf('window.DB = DB;', startIdx);
      
      if (endIdx !== -1 && endIdx - startIdx < 4000) {
          content = content.substring(0, startIdx) + newDB + '\n\n' + content.substring(endIdx + 5);
      } else if (windowDbIdx !== -1) {
          content = content.substring(0, startIdx) + newDB + '\n\n' + content.substring(windowDbIdx + 15);
      }
      fs.writeFileSync(file, content);
      console.log('Fixed DB in ' + file);
  }
}
