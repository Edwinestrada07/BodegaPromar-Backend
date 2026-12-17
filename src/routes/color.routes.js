/** Rutas para manejar las operaciones relacionadas con los colores. **/

const express = require('express');
const router = express.Router();

const controller = require('../controllers/color.controller');
const { subirImagenColor } = require('../middlewares/colorImage.middleware');
const {
    authenticateToken,
    authorizeRoles,
} = require('../middlewares/auth.middleware');

router.get('/', authenticateToken, controller.obtenerTodos);
router.get('/:id', authenticateToken, controller.obtenerPorId);
router.post(
    '/',
    authenticateToken,
    authorizeRoles('ADMINISTRADOR'),
    subirImagenColor,
    controller.crear
);
router.put(
    '/:id',
    authenticateToken,
    authorizeRoles('ADMINISTRADOR'),
    subirImagenColor,
    controller.actualizar
);

module.exports = router;
