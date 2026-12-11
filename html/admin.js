'use strict';

// A new email link can reuse the tab that displayed an expired or used link.
if (location.pathname.endsWith('/admin_acessar.php')) {
    window.addEventListener('hashchange', () => {
        // Force a GET even if this tab last showed a failed POST confirmation.
        if (location.hash) location.replace(location.pathname + '?novo=1' + location.hash);
    });
}
const tokenInput = document.getElementById('token_link');
if (tokenInput) {
    const token = new URLSearchParams(location.hash.slice(1)).get('t') || '';
    history.replaceState(null, '', location.pathname);
    if (/^[a-f0-9]{64}$/.test(token)) {
        tokenInput.value = token;
        document.getElementById('confirmar_link').disabled = false;
    } else {
        document.getElementById('mensagem_link').textContent = 'Abra o link completo recebido por e-mail ou peça um novo acesso.';
    }
}
for (const form of document.querySelectorAll('[data-submit-unico]')) {
    form.addEventListener('submit', event => {
        if (form.dataset.enviado) { event.preventDefault(); return; }
        form.dataset.enviado = '1';
        form.querySelector('button[type="submit"]').disabled = true;
    });
}
const cameraForm = document.getElementById('form_camera');
if (cameraForm) {
    const movimento = document.getElementById('camera_movimento');
    const limite = document.getElementById('camera_limite');
    const descricao = document.getElementById('descricao_limite');
    const margens = document.getElementById('descricao_margens');
    function describe() {
        descricao.textContent = limite.value === 'carrinho'
            ? 'O carrinho fica sempre no centro, mesmo que apareça espaço externo ao mapa. Essa opção prevalece sobre o movimento por margem.'
            : 'Mostra o máximo do labirinto, sem espaço externo nas bordas. Quando o mapa cabe inteiro, fica alinhado ao canto superior esquerdo.';
        margens.textContent = limite.value === 'labirinto' && movimento.value === 'margem'
            ? 'O carrinho só entra nessa faixa quando a câmera atinge o limite do mapa. Se necessário, a margem diminui para manter o carrinho inteiro visível.'
            : 'Estes percentuais serão usados ao escolher “Rolar ao chegar à margem” com o labirinto preso às bordas.';
    }
    movimento.addEventListener('change', describe);
    limite.addEventListener('change', describe);
    document.getElementById('camera_padrao').addEventListener('click', () => {
        movimento.value = 'acompanhar'; limite.value = 'labirinto';
        document.getElementById('margem_x').value = '10';
        document.getElementById('margem_y').value = '10';
        describe();
    });
    describe();
}
