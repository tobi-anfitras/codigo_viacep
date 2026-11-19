//conectar API

const express = require('express');
const { normalizarCep, buscarCep } = require('../services/viaep');

const router = express.router();


//GET /api/cep/:cep -> ex : /api/cep/01001000 ou /api/cep/01001-000
router.get('/:cep', async (req, res) => {
    const cep = normalizarCep(req.params.cep);
    if (!cep) {
        return res.status(400).json({ error: 'CEP INVALIDO informe 8 digitos' });
    }


    try {
        const endereco = await buscarCep(cep);
        if (!endereco) return res.status(404).json({ error: 'CEP não encontrado' });
        return res.json(endereco);

    } catch (err) {
        console.error('Erro ao consultar CEP', err.message);
        return res.status(502).json({ error: 'erro ao consultar o serviço de CEP' });
    }

});

module.exports = router;