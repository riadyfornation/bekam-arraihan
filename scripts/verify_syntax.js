const fs = require('fs');
const vm = require('vm');

function checkFile(filename) {
  try {
    const content = fs.readFileSync(filename, 'utf8');
    const startIdx = content.indexOf('<script>');
    const endIdx = content.lastIndexOf('</script>');
    if (startIdx === -1 || endIdx === -1) {
      console.log(`No script found in ${filename}`);
      return;
    }
    const script = content.substring(startIdx + 8, endIdx);
    new vm.Script(script);
    console.log(`PASS: ${filename} JavaScript is syntax-error-free!`);
  } catch (err) {
    console.error(`FAIL: ${filename}:`, err);
  }
}

checkFile('public/customer.html');
checkFile('public/therapist.html');
checkFile('public/admin.html');
checkFile('public/index.html');
