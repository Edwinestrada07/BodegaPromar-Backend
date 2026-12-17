'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn(
            'movimientos_inventario',
            'fecha_compra',
            {
                type: Sequelize.DATEONLY,
                allowNull: true,
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.removeColumn(
            'movimientos_inventario',
            'fecha_compra'
        );
    },
};
