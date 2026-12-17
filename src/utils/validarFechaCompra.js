const validarFechaCompra = (fechaCompra) => {
    if (typeof fechaCompra !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fechaCompra)) {
        throw new Error('fecha_compra debe tener el formato YYYY-MM-DD');
    }

    const fecha = new Date(`${fechaCompra}T00:00:00.000Z`);

    if (
        Number.isNaN(fecha.getTime()) ||
        fecha.toISOString().slice(0, 10) !== fechaCompra
    ) {
        throw new Error('fecha_compra debe ser una fecha válida');
    }
};

module.exports = validarFechaCompra;
