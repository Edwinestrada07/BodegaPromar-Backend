const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const multer = require('multer');

const colorImagesDirectory = path.join(__dirname, '..', '..', 'uploads', 'colores');
const supportedImageTypes = new Map([
    ['image/jpeg', { extension: 'jpg', signature: (buffer) => buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff }],
    ['image/png', { extension: 'png', signature: (buffer) => buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) }],
    ['image/webp', { extension: 'webp', signature: (buffer) => buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP' }],
]);

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
    },
    fileFilter(req, file, callback) {
        if (!supportedImageTypes.has(file.mimetype)) {
            callback(new Error('La imagen debe ser JPG, PNG o WebP'));
            return;
        }

        callback(null, true);
    },
});

const subirImagenColor = (req, res, next) => {
    upload.single('imagen')(req, res, async (uploadError) => {
        if (uploadError) {
            const statusCode = uploadError instanceof multer.MulterError &&
                uploadError.code === 'LIMIT_FILE_SIZE'
                ? 413
                : 400;

            res.status(statusCode).json({
                success: false,
                message: statusCode === 413
                    ? 'La imagen no puede superar los 5 MB'
                    : uploadError.message,
            });
            return;
        }

        if (!req.file) {
            next();
            return;
        }

        try {
            const imageType = supportedImageTypes.get(req.file.mimetype);
            if (!imageType.signature(req.file.buffer)) {
                res.status(400).json({
                    success: false,
                    message: 'El archivo no corresponde a una imagen JPG, PNG o WebP válida',
                });
                return;
            }

            await fs.mkdir(colorImagesDirectory, { recursive: true });
            const filename = `${crypto.randomUUID()}.${imageType.extension}`;
            const filePath = path.join(colorImagesDirectory, filename);
            await fs.writeFile(filePath, req.file.buffer, { flag: 'wx' });
            req.colorImagePath = filePath;
            req.colorImageUrl = `/uploads/colores/${filename}`;
            next();
        } catch (error) {
            console.error('Error al almacenar la imagen del color:', error);
            res.status(500).json({
                success: false,
                message: 'No fue posible almacenar la imagen del color',
            });
        }
    });
};

const eliminarImagenColor = async (imageUrl) => {
    if (!imageUrl || !imageUrl.startsWith('/uploads/colores/')) {
        return;
    }

    const filename = path.basename(imageUrl);
    await fs.unlink(path.join(colorImagesDirectory, filename)).catch((error) => {
        if (error.code !== 'ENOENT') {
            throw error;
        }
    });
};

module.exports = {
    subirImagenColor,
    eliminarImagenColor,
};
