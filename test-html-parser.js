// Test HTML parser
const testHtml1 = '<p><span style="color: #a855f7">ssfdfs</span></p>';
const testHtml2 = '<p><span style="color: rgb(168, 85, 247)">ssfdfs</span></p>';
const testHtml3 = '<p style="color: #a855f7">ssfdfs</p>';

console.log('Test HTML 1:', testHtml1);
console.log('Test HTML 2:', testHtml2);
console.log('Test HTML 3:', testHtml3);

// Test regex patterns
const styleMatch1 = testHtml1.match(/style=["']([^"']+)["']/i);
console.log('Style match 1:', styleMatch1);

const styleMatch2 = testHtml2.match(/style=["']([^"']+)["']/i);
console.log('Style match 2:', styleMatch2);

if (styleMatch1) {
  const hexMatch = styleMatch1[1].match(/color:\s*#([0-9a-fA-F]{6})/i);
  console.log('Hex match:', hexMatch);
}

if (styleMatch2) {
  const rgbMatch = styleMatch2[1].match(/color:\s*rgb\((\d+),\s*(\d+),\s*(\d+)\)/i);
  console.log('RGB match:', rgbMatch);
}
