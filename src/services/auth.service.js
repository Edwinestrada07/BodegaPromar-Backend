/** Este archivo es un servicio de autenticación que contiene la función de inicio de sesión. La función de inicio 
    de sesión verifica las credenciales del usuario y genera un token JWT si las credenciales son válidas.
**/

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sequelize = require('../config/database');

const userRepository = require('../repositories/user.repository');

const normalizarEmail = (email) => email.trim().toLowerCase();

const crearError = (mensaje, statusCode) => {
    const error = new Error(mensaje);
    error.statusCode = statusCode;
    return error;
};

const login = async (email, password) => {
    const usuario = await userRepository.findByEmail(
        normalizarEmail(email)
    );

    if (!usuario) {
        throw new Error('Correo o contraseña inválidos');
    }

    if (usuario.estado !== 'ACTIVO') {
        throw new Error('El usuario está inactivo');
    }

    const passwordValida = await bcrypt.compare(
        password,
        usuario.password_hash
    );

    if (!passwordValida) {
        throw new Error('Correo o contraseña inválidos');
    }

    const token = jwt.sign(
        {
            id: usuario.id,
            email: usuario.email,
            rol: usuario.rol.nombre,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '8h',
        }
    );

    return {
        usuario: {
            id: usuario.id,
            nombre: usuario.nombre,
            apellido: usuario.apellido,
            email: usuario.email,
            rol: usuario.rol.nombre,
        },
        token,
    };
};

const crearUsuario = async (data, roleResolver) => {
    const {
        nombre,
        apellido,
        email,
        password,
    } = data;
    const emailNormalizado = normalizarEmail(email);

    if (Buffer.byteLength(password, 'utf8') > 72) {
        throw crearError(
            'La contraseña no puede superar 72 bytes',
            400
        );
    }

    const transaction = await sequelize.transaction();

    try {
        const existente = await userRepository.findByEmail(
            emailNormalizado,
            transaction
        );

        if (existente) {
            throw crearError(
                'Ya existe un usuario registrado con ese correo',
                409
            );
        }

        const role = await roleResolver(transaction);

        if (!role) {
            throw crearError(
                'El rol solicitado no existe o está inactivo',
                400
            );
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const usuarioCreado = await userRepository.create(
            {
                rol_id: role.id,
                nombre: nombre.trim(),
                apellido: apellido.trim(),
                email: emailNormalizado,
                password_hash: passwordHash,
                estado: 'ACTIVO',
            },
            transaction
        );

        const usuario = await userRepository.findById(
            usuarioCreado.id,
            transaction
        );

        await transaction.commit();
        return usuario;
    } catch (error) {
        await transaction.rollback();

        if (error.name === 'SequelizeUniqueConstraintError') {
            throw crearError(
                'Ya existe un usuario registrado con ese correo',
                409
            );
        }

        throw error;
    }
};

const registrar = async (data) => {
    return await crearUsuario(data, (transaction) =>
        userRepository.findRoleByName('OPERARIO', transaction)
    );
};

const crearUsuarioAdministrativo = async (data) => {
    return await crearUsuario(data, (transaction) =>
        userRepository.findRoleById(data.rol_id, transaction)
    );
};

const obtenerRoles = async () => {
    return await userRepository.findAllRoles();
};

const obtenerUsuarios = async () => {
    return await userRepository.findAllSafe();
};

module.exports = {
    login,
    registrar,
    crearUsuarioAdministrativo,
    obtenerRoles,
    obtenerUsuarios,
};