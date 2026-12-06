/** Este archivo es un repositorio que contiene funciones para interactuar con la tabla de usuarios en la base 
    de datos. 
**/

const { User, Role } = require('../models');

/** Busca un usuario en la base de datos por su correo electrónico. **/
const findByEmail = async (email, transaction = null) => {
    return await User.findOne({
        where: {
            email,
        },
        transaction,
        include: [
            {
                model: Role,
                as: 'rol',
                attributes: [
                    'id',
                    'nombre',
                ],
            },
        ],
    });
};

const findRoleByName = async (nombre, transaction = null) => {
    return await Role.findOne({
        where: {
            nombre,
            estado: true,
        },
        transaction,
    });
};

const findRoleById = async (id, transaction = null) => {
    return await Role.findOne({
        where: {
            id,
            estado: true,
        },
        transaction,
    });
};

const findAllRoles = async () => {
    return await Role.findAll({
        where: {
            estado: true,
        },
        attributes: ['id', 'nombre', 'descripcion'],
        order: [['nombre', 'ASC']],
    });
};

const create = async (data, transaction) => {
    return await User.create(data, { transaction });
};

const findById = async (id, transaction = null) => {
    return await User.findByPk(id, {
        transaction,
        attributes: {
            exclude: ['password_hash'],
        },
        include: [
            {
                model: Role,
                as: 'rol',
                attributes: ['id', 'nombre'],
            },
        ],
    });
};

const findAllSafe = async () => {
    return await User.findAll({
        attributes: {
            exclude: ['password_hash'],
        },
        include: [
            {
                model: Role,
                as: 'rol',
                attributes: ['id', 'nombre'],
            },
        ],
        order: [['created_at', 'DESC']],
    });
};

module.exports = {
    findByEmail,
    findRoleByName,
    findRoleById,
    findAllRoles,
    create,
    findById,
    findAllSafe,
};