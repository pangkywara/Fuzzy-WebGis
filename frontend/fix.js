const fs = require('fs');
let code = fs.readFileSync('/Users/pangkywaradjodi/SIG/pertemuan_1_Pak_Yus/frontend/src/App.jsx', 'utf8');
code = code.replace(/\\`/g, '`');
code = code.replace(/\\\$/g, '$');
fs.writeFileSync('/Users/pangkywaradjodi/SIG/pertemuan_1_Pak_Yus/frontend/src/App.jsx', code);
