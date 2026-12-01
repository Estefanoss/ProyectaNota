const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const base = path
            .basename(file.originalname, ext)
            .replace(/[^a-zA-Z0-9_-]/g, '_')
            .slice(0, 50);
        const unique = `${Date.now()}_${Math.round(Math.random() * 1e6)}`;
        cb(null, `${unique}_${base}${ext}`);
    }
});

const allowedExt = new Set([
    '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx',
    '.txt', '.md', '.zip', '.rar', '.png', '.jpg', '.jpeg', '.webp'
]);

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowedExt.has(ext)) {
            return cb(null, true);
        }
        return cb(new Error('Tipo de archivo no permitido. Usa PDF, Office, TXT, ZIP o imagen.'));
    }
});

module.exports = upload;
