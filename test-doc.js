const PizZip = require('pizzip');
const Docxtemplater = require('docxtemplater');
const fs = require('fs');

// Create a very basic docx with pizzip manually or just test the delimiters? 
// getFullText() just gets all the text of the document.
// Actually, let's just create a basic zip that represents a valid docx with \{text\} and see if getFullText has them.
// A docx is just a zip with word/document.xml.
const zip = new PizZip();
zip.file('word/document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>{my_tag}</w:t></w:r></w:p></w:body></w:document>');

// Add relations and stuff so Docxtemplater doesn't throw about invalid docx
zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');

try {
  const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });
  console.log("Full text is:", doc.getFullText());
} catch (e) {
  console.log("Error:", e);
}
