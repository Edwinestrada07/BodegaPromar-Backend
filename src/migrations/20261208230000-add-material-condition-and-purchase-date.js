'use strict';

const caracteristicasMaterial = [
    'tipo_material_id',
    'color_id',
    'textura_id',
    'espesor_mm',
    'largo_mm',
    'ancho_mm',
];

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('materiales', 'fecha_compra', {
            type: Sequelize.DATEONLY,
            allowNull: true,
        });

        await queryInterface.addColumn('materiales', 'estado_material', {
            type: Sequelize.ENUM('NUEVO', 'SOBRANTE', 'DAÑADO'),
            allowNull: true,
        });

        await queryInterface.removeConstraint(
            'materiales',
            'unique_material_caracteristicas'
        );

        await queryInterface.addConstraint('materiales', {
            fields: [...caracteristicasMaterial, 'estado_material'],
            type: 'unique',
            name: 'unique_material_caracteristicas_estado',
        });
    },

    async down(queryInterface) {
        await queryInterface.removeConstraint(
            'materiales',
            'unique_material_caracteristicas_estado'
        );

        await queryInterface.addConstraint('materiales', {
            fields: caracteristicasMaterial,
            type: 'unique',
            name: 'unique_material_caracteristicas',
        });

        await queryInterface.removeColumn('materiales', 'estado_material');
        await queryInterface.removeColumn('materiales', 'fecha_compra');
        await queryInterface.sequelize.query(
            'DROP TYPE IF EXISTS "enum_materiales_estado_material";'
        );
    },
};
