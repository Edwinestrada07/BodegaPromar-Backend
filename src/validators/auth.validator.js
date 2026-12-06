const {
    body,
    validationResult,
} = require('express-validator');

const validarResultado = (req, res, next) => {
    const errores = validationResult(req);

    if (!errores.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Datos de autenticación inválidos',
            errors: errores.array().map((error) => ({
                campo: error.path,
                mensaje: error.msg,
            })),
        });
    }

    return next();
};

const validarEmail = [
    body('email')
        .isString()
        .withMessage('email debe ser texto')
        .bail()
        .trim()
        .isEmail()
        .withMessage('email debe tener un formato válido')
        .isLength({ max: 150 })
        .withMessage('email no puede superar 150 caracteres'),
];

const validarPasswordLogin = body('password')
    .isString()
    .withMessage('password debe ser texto')
    .bail()
    .notEmpty()
    .withMessage('password es obligatorio')
    .isLength({ max: 72 })
    .withMessage('password no puede superar 72 caracteres');

const validarPasswordRegistro = body('password')
    .isString()
    .withMessage('password debe ser texto')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('password debe tener entre 8 y 72 caracteres');

const validarLogin = [
    ...validarEmail,
    validarPasswordLogin,
    validarResultado,
];

const validarRegistro = [
    body('nombre')
        .isString()
        .withMessage('nombre debe ser texto')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('nombre es obligatorio')
        .isLength({ max: 100 })
        .withMessage('nombre no puede superar 100 caracteres'),
    body('apellido')
        .isString()
        .withMessage('apellido debe ser texto')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('apellido es obligatorio')
        .isLength({ max: 100 })
        .withMessage('apellido no puede superar 100 caracteres'),
    ...validarEmail,
    validarPasswordRegistro,
    body('rol_id')
        .not()
        .exists()
        .withMessage('El rol del registro público se asigna automáticamente'),
    body('rol')
        .not()
        .exists()
        .withMessage('El rol del registro público se asigna automáticamente'),
    validarResultado,
];

const validarCreacionAdministrativa = [
    body('nombre')
        .isString()
        .withMessage('nombre debe ser texto')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('nombre es obligatorio')
        .isLength({ max: 100 })
        .withMessage('nombre no puede superar 100 caracteres'),
    body('apellido')
        .isString()
        .withMessage('apellido debe ser texto')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('apellido es obligatorio')
        .isLength({ max: 100 })
        .withMessage('apellido no puede superar 100 caracteres'),
    ...validarEmail,
    validarPasswordRegistro,
    body('rol_id')
        .isUUID()
        .withMessage('rol_id debe ser un UUID válido'),
    validarResultado,
];

module.exports = {
    validarLogin,
    validarRegistro,
    validarCreacionAdministrativa,
};