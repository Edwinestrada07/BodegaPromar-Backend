/** Rutas para manejar las operaciones relacionadas con los tipos de material. **/

const express = require('express');
const router = express.Router();

const controller = require('../controllers/tipoMaterial.controller');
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
    controller.crear
);
router.put(
    '/:id',
    authenticateToken,
    authorizeRoles('ADMINISTRADOR'),
    controller.actualizar
);

module.exports = router;