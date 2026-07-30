const express = require('express');
const path = require('path');
const app = express();

// Phục vụ các file tĩnh trong thư mục (index.html, css, js...)
app.use(express.static(__dirname));

// Trả về trang web index.html khi truy cập
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Render tự cấp cổng PORT ngẫu nhiên
const PORT = process.env.PORT || 10000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});