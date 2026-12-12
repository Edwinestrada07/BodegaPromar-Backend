/** Rutas para manejar las solicitudes relacionadas con los niveles. **/

const express = require('express');
const router = express.Router();

const controller = require('../controllers/nivel.controller');
const {
    authenticateToken,
    authorizeRoles,
} = require('../middlewares/auth.middleware');

router.get('/', authenticateToken, controller.obtenerTodas);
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
