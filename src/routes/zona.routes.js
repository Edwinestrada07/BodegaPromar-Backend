/** Rutas para manejar las solicitudes relacionadas con las zonas. **/

const express = require('express');
const router = express.Router();

const zonaController = require('../controllers/zona.controller');
const {
    authenticateToken,
    authorizeRoles,
} = require('../middlewares/auth.middleware');

router.get('/', authenticateToken, zonaController.obtenerTodas);
router.get('/:id', authenticateToken, zonaController.obtenerPorId);
router.get('/:id/estructura', authenticateToken, zonaController.obtenerEstructura);
router.post(
    '/',
    authenticateToken,
    authorizeRoles('ADMINISTRADOR'),
    zonaController.crear
);
router.put(
    '/:id',
    authenticateToken,
    authorizeRoles('ADMINISTRADOR'),
    zonaController.actualizar
);

module.exports = router;