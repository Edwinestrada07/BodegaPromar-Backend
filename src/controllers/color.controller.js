/** Controlador para manejar las operaciones relacionadas con los colores. **/

const service = require('../services/color.service');
const { eliminarImagenColor } = require('../middlewares/colorImage.middleware');

const limpiarImagenNueva = async (req) => {
    if (!req.colorImageUrl) return;

    try {
        await eliminarImagenColor(req.colorImageUrl);
    } catch (error) {
        console.error('Error al limpiar una imagen de color sin guardar:', error);
    }
};

const obtenerDatosColor = (req) => {
    const data = { ...req.body };
    delete data.imagen_url;

    if (req.colorImageUrl) {
        data.imagen_url = req.colorImageUrl;
    }

    return data;
};

/* Obtiene todos los colores de la base de datos. **/
const obtenerTodos = async (req, res) => {
    try {
        const colores = await service.obtenerTodos();
        res.status(200).json({
            success: true,
            data: colores,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/* Obtiene un color por su ID de la base de datos. **/
const obtenerPorId = async (req, res) => {
    try {
        const color = await service.obtenerPorId(req.params.id);
        res.status(200).json({
            success: true,
            data: color,
        });
    } catch (error) {
        res.status(404).json({
            success: false,
            message: error.message,
        });
    }
};

/* Crea un nuevo color en la base de datos. **/
const crear = async (req, res) => {
    try {
        const color = await service.crear(obtenerDatosColor(req));
        res.status(201).json({
            success: true,
            message: 'Color creado correctamente',
            data: color,
        });
    } catch (error) {
        await limpiarImagenNueva(req);
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

/* Actualiza un color existente en la base de datos. **/
const actualizar = async (req, res) => {
    try {
        const colorAnterior = req.colorImageUrl
            ? await service.obtenerPorId(req.params.id)
            : null;
        const color = await service.actualizar(
            req.params.id,
            obtenerDatosColor(req),
        );

        if (colorAnterior?.imagen_url) {
            try {
                await eliminarImagenColor(colorAnterior.imagen_url);
            } catch (error) {
                console.error('No fue posible eliminar la imagen anterior del color:', error);
            }
        }

        res.status(200).json({
            success: true,
            message: 'Color actualizado correctamente',
            data: color,
        });
    } catch (error) {
        await limpiarImagenNueva(req);
        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

module.exports = {
    obtenerTodos,
    obtenerPorId,
    crear,
    actualizar,
};
