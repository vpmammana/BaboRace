export const CAMERA_PADRAO = Object.freeze({
    movimento: 'acompanhar',
    limite: 'labirinto',
    margem_x: 10,
    margem_y: 10,
});

export function normaliza_camera(valor) {
    const config = valor && typeof valor === 'object' ? valor : {};
    const percentual = (numero, padrao) => typeof numero === 'number' && Number.isFinite(numero)
        ? Math.max(0, Math.min(40, numero)) : padrao;
    return {
        movimento: ['acompanhar', 'margem'].includes(config.movimento) ? config.movimento : CAMERA_PADRAO.movimento,
        limite: ['labirinto', 'carrinho', 'adaptativo'].includes(config.limite) ? config.limite : CAMERA_PADRAO.limite,
        margem_x: percentual(config.margem_x, CAMERA_PADRAO.margem_x),
        margem_y: percentual(config.margem_y, CAMERA_PADRAO.margem_y),
    };
}
