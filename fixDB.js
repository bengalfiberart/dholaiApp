const fs = require('fs');
const files = ['dholai-admin.html', 'dholai-customer.html', 'dholai-staff.html'];
const injectContent = fs.readFileSync('injectDB.js', 'utf8');
const newDBMatch = injectContent.match(/const dbScript = `([\s\S]*?)`;/);
const newDB = newDBMatch[1].trim();

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  const regex = /<script>\s*const DB = \{[\s\S]*?\(\)\);\s*/;
  if(regex.test(content)) {
      content = content.replace(regex, '<script>\n' + newDB + '\n\n');
      fs.writeFileSync(file, content);
      console.log('Updated DB in ' + file);
  }
}
