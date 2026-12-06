/** Este archivo es un controlador que maneja las solicitudes de inicio de sesión de los usuarios. **/

const authService = require('../services/auth.service');

const responderErrorDeRegistro = (res, error, accion) => {
    console.error(`Error al ${accion}:`, error);

    if (error.statusCode) {
        return res.status(error.statusCode).json({
            success: false,
            message: error.message,
        });
    }

    return res.status(500).json({
        success: false,
        message: 'No fue posible completar el registro',
    });
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const resultado = await authService.login(
            email,
            password
        );

        return res.status(200).json({
            success: true,
            message: 'Inicio de sesión exitoso',
            data: resultado,
        });

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: error.message,
        });
    }
};

const registrar = async (req, res) => {
    try {
        const usuario = await authService.registrar(req.body);

        return res.status(201).json({
            success: true,
            message: 'Usuario registrado correctamente con el rol OPERARIO',
            data: {
                usuario: {
                    id: usuario.id,
                    nombre: usuario.nombre,
                    apellido: usuario.apellido,
                    email: usuario.email,
                    rol: usuario.rol.nombre,
                },
            },
        });
    } catch (error) {
        return responderErrorDeRegistro(
            res,
            error,
            'registrar usuario'
        );
    }
};

const crearUsuarioAdministrativo = async (req, res) => {
    try {
        const usuario =
            await authService.crearUsuarioAdministrativo(req.body);

        return res.status(201).json({
            success: true,
            message: 'Usuario creado correctamente',
            data: {
                usuario: {
                    id: usuario.id,
                    nombre: usuario.nombre,
                    apellido: usuario.apellido,
                    email: usuario.email,
                    rol: usuario.rol.nombre,
                },
            },
        });
    } catch (error) {
        return responderErrorDeRegistro(
            res,
            error,
            'crear usuario administrativo'
        );
    }
};

const obtenerRoles = async (req, res) => {
    try {
        const roles = await authService.obtenerRoles();

        return res.status(200).json({
            success: true,
            data: roles,
        });
    } catch (error) {
        console.error('Error al consultar roles:', error);

        return res.status(500).json({
            success: false,
            message: 'No fue posible consultar los roles',
        });
    }
};

const obtenerUsuarios = async (req, res) => {
    try {
        const usuarios = await authService.obtenerUsuarios();

        return res.status(200).json({
            success: true,
            data: usuarios,
        });
    } catch (error) {
        console.error('Error al consultar usuarios:', error);

        return res.status(500).json({
            success: false,
            message: 'No fue posible consultar los usuarios',
        });
    }
};

const getCurrentUser = async (req, res) => {
    return res.status(200).json({
        success: true,
        data: {
            usuario: req.usuario,
        },
    });
};

module.exports = {
    login,
    registrar,
    crearUsuarioAdministrativo,
    obtenerRoles,
    obtenerUsuarios,
    getCurrentUser,
};