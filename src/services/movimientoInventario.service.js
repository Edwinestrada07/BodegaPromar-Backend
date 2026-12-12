/** Este archivo contiene el servicio para manejar las operaciones relacionadas con los movimientos de 
    inventario. **/

const repository = require('../repositories/movimientoInventario.repository');

const ZONA_HORARIA_REPORTE = 'America/Bogota';
const NOMBRES_MAQUINAS_SECC = ['SECC 1', 'SECC 2', 'SECC 3', 'SECC 4'];

const formatearFecha = (fecha) =>
    fecha.toISOString().slice(0, 10);

const obtenerRangoReporte = (periodo, ahora = new Date()) => {
    if (!['semanal', 'mensual'].includes(periodo)) {
        const error = new Error(
            'El periodo debe ser semanal o mensual',
        );
        error.statusCode = 400;
        throw error;
    }

    const partesFecha = new Intl.DateTimeFormat('en-CA', {
        timeZone: ZONA_HORARIA_REPORTE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    })
        .formatToParts(ahora)
        .reduce((partes, parte) => {
            if (parte.type !== 'literal') {
                partes[parte.type] = Number(parte.value);
            }
            return partes;
        }, {});

    let inicioCalendario;
    let finCalendario;

    if (periodo === 'semanal') {
        const fechaActual = new Date(Date.UTC(
            partesFecha.year,
            partesFecha.month - 1,
            partesFecha.day,
        ));
        const diasDesdeLunes = (fechaActual.getUTCDay() + 6) % 7;
        inicioCalendario = new Date(
            fechaActual.getTime() - diasDesdeLunes * 24 * 60 * 60 * 1000,
        );
        finCalendario = new Date(
            inicioCalendario.getTime() + 7 * 24 * 60 * 60 * 1000,
        );
    } else {
        inicioCalendario = new Date(Date.UTC(
            partesFecha.year,
            partesFecha.month - 1,
            1,
        ));
        finCalendario = new Date(Date.UTC(
            partesFecha.year,
            partesFecha.month,
            1,
        ));
    }

    return {
        desde: new Date(Date.UTC(
            inicioCalendario.getUTCFullYear(),
            inicioCalendario.getUTCMonth(),
            inicioCalendario.getUTCDate(),
            5,
        )),
        hasta: new Date(Date.UTC(
            finCalendario.getUTCFullYear(),
            finCalendario.getUTCMonth(),
            finCalendario.getUTCDate(),
            5,
        )),
        fecha_inicio: formatearFecha(inicioCalendario),
        fecha_fin: formatearFecha(
            new Date(finCalendario.getTime() - 24 * 60 * 60 * 1000),
        ),
    };
};

/** Obtener todos los registros de movimientos de inventario. **/
const obtenerTodos = async () => {
    return await repository.findAll();
};

/** Obtener un registro de movimiento de inventario por su ID. **/
const obtenerPorId = async (id) => {
    const movimiento =
        await repository.findById(id);

    if (!movimiento) {

        throw new Error(
            'El movimiento de inventario no existe'
        );

    }
    return movimiento;
};

const obtenerReporteSalidas = async (periodo) => {
    const rango = obtenerRangoReporte(periodo);
    const { maquinas, totales } =
        await repository.findSalidasAgrupadasPorMaquina({
            desde: rango.desde,
            hasta: rango.hasta,
        });
    const maquinasPorNombre = new Map(
        maquinas.map((maquina) => [maquina.nombre, maquina]),
    );
    const totalesPorId = new Map(
        totales.map((total) => [
            total.maquina_corte_id,
            {
                planchas: Number(total.planchas_enviadas),
                salidas: Number(total.cantidad_salidas),
            },
        ]),
    );
    const resumenMaquinas = NOMBRES_MAQUINAS_SECC.map((nombre) => {
        const maquina = maquinasPorNombre.get(nombre);
        const total = maquina && totalesPorId.get(maquina.id);

        return {
            nombre,
            planchas_enviadas: total?.planchas || 0,
            cantidad_salidas: total?.salidas || 0,
        };
    });

    return {
        periodo,
        zona_horaria: ZONA_HORARIA_REPORTE,
        fecha_inicio: rango.fecha_inicio,
        fecha_fin: rango.fecha_fin,
        total_planchas: resumenMaquinas.reduce(
            (suma, maquina) => suma + maquina.planchas_enviadas,
            0,
        ),
        total_salidas: resumenMaquinas.reduce(
            (suma, maquina) => suma + maquina.cantidad_salidas,
            0,
        ),
        maquinas: resumenMaquinas,
    };
};

module.exports = {
    obtenerTodos,
    obtenerPorId,
    obtenerReporteSalidas,
};