/** Este archivo contiene el repositorio para manejar las operaciones de la tabla movimientos_inventario 
    en la base de datos. Proporciona funciones para obtener todos los registros, obtener un registro por 
    ID y crear un nuevo registro. 
**/

const {
    MovimientoInventario,
    Material,
    MaquinaCorte,
    Nivel,
    Estante,
    Zona,
} = require('../models');
const { Op, col, fn } = require('sequelize');

const NOMBRES_MAQUINAS_SECC = ['SECC 1', 'SECC 2', 'SECC 3', 'SECC 4'];

const incluirNivel = (alias) => ({
    model: Nivel,
    as: alias,
    include: [
        {
            model: Estante,
            as: 'estante',
            include: [
                {
                    model: Zona,
                    as: 'zona',
                },
            ],
        },
    ],
});

/** Repositorio para manejar las operaciones de la tabla movimientos_inventario en la base de datos.
    Proporciona funciones para obtener todos los registros, obtener un registro por ID y crear un nuevo registro.
**/
const findAll = async () => {
    return await MovimientoInventario.findAll({
        include: [

            {
                model: Material,
                as: 'material',
            },

            {
                model: MaquinaCorte,
                as: 'maquinaCorte',
            },

            incluirNivel('nivelOrigen'),
            incluirNivel('nivelDestino'),

        ],

        order: [
            ['created_at', 'DESC'],
        ],

    });

};

/** Función para obtener un registro de movimiento de inventario por su ID. **/
const findById = async (id) => {
    return await MovimientoInventario.findByPk(
        id,
        {

            include: [

                {
                    model: Material,
                    as: 'material',
                },

                {
                    model: MaquinaCorte,
                    as: 'maquinaCorte',
                },

                incluirNivel('nivelOrigen'),
                incluirNivel('nivelDestino'),

            ],

        }
    );

};

const findSalidasAgrupadasPorMaquina = async ({ desde, hasta }) => {
    const maquinas = await MaquinaCorte.findAll({
        attributes: ['id', 'nombre'],
        where: {
            nombre: {
                [Op.in]: NOMBRES_MAQUINAS_SECC,
            },
        },
        raw: true,
    });

    if (maquinas.length === 0) {
        return { maquinas, totales: [] };
    }

    const totales = await MovimientoInventario.findAll({
        attributes: [
            'maquina_corte_id',
            [fn('SUM', col('cantidad')), 'planchas_enviadas'],
            [fn('COUNT', col('id')), 'cantidad_salidas'],
        ],
        where: {
            tipo_movimiento: 'SALIDA_SECC',
            maquina_corte_id: {
                [Op.in]: maquinas.map((maquina) => maquina.id),
            },
            created_at: {
                [Op.gte]: desde,
                [Op.lt]: hasta,
            },
        },
        group: ['maquina_corte_id'],
        raw: true,
    });

    return { maquinas, totales };
};

/** Función para crear un nuevo registro de movimiento de inventario. **/
const create = async (
    data,
    transaction = null
) => {

    return await MovimientoInventario.create(
        data,
        {
            transaction,
        }
    );

};

module.exports = {
    findAll,
    findById,
    findSalidasAgrupadasPorMaquina,
    create,
};