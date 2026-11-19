//CRUD local

const express = require('express');
const { normalizarCep, buscarCep } = require('../services/viaep');

const router = express.Router();

//"banco de dados" na memoria(os dados somem quando o servidor é reiniciado)

let enderecos = [];
let proximoId = 1;

const CAMPOS_EDITAVEIS = ['nome', 'numero', 'complemento', 'logradouro', 'bairro', 'cidade', 'estado']

function encontrar(id) {
    return enderecos.find((e) => e.id === Number(id));
}

//READ - lista todos ( GET /api/enderecos?cidade=São paulo)

router.get('/', (req, res) => {
    const { cidade, estado } = req.query;
    let lista = enderecos;
    if (cidade) lista = lista.filter((e) => e.cidade?.toLowerCase()) === cidade.toLowerCase();
    if (estado) lista = lista.filter((e) => e.estado?.toLowerCase()) === estado.toLowerCase();
    res.json(lista);
})

//READ x id (GET /api/enderecos/)

router.get('/:id', (req, res) => {
    const endereco = encontrar(req.params.id);
    if (!endereco) return res.status(404).json({ error: 'endereço não encontrado' })
    res.json(endereco);
});

//CREATE (POST /api/enderecos) body: { nome? numero? complemento?......}

router.post('/', async (req, res) => {
    const { cep, nome = '', numero = '', complemento } = req.body || {};
    const ceplimpo = normalizarCep(cep);
    if (!ceplimpo) return res.status(400).json({ error: 'CEP invalido, informe 8 digitos' });

    try {
        const dadosCep = await buscarCep(Ceplimpo);
        if (!dadosCep) return res.status(404).json({ error: 'CEP não encontrado' });


        const novo = {
            id: proximoId++,
            nome,
            numero,
            ...dadosCep,
            complemento: complemento ?? dadosCep.complemento,
            criadoEm: new Date().toISOString(),
            atualizadoEm: new Date().toISOString()
        };

        enderecos.push(novo);
        res.status(201).json(novo);

    } catch (err) {
        console.error('Erro ao consultar CEP', err.message);
        return res.status(502).json({ error: 'Erro ao consultar o serviço de CEP' })
    }

});

//UPDATE (PUT /api/enderecos/1) se for diferente tem que usar enontrarCep

router.put('/:id', async (req, res) => {
    const endereco = encontrar(req.params.id);
    if (!endereco) return res.status(404).json({ error: 'endereço não encontrado' });

    const body = req.body || {};
    try {
        if (body.cep !== undefined) {
            const cepLimpo = normalizarCep(body.cep);
            if (!cepLimpo) return res.status(400).json({ error: 'CEP invalido, informe 8 digitos' });

            if (cepLimpo !== endereco.cep.replace(/\D/g, '')) {
                const dadosCep = await buscarCep(cepLimpo);
                if (!dadosCep) return res.status(404).json({ error: 'CEP não encontrado' });
                Object.assign(endereco, dadosCep)
            }
        }
        for (const campo of CAMPOS_EDITAVEIS) {
            if (body[campo] !== undefined) endereco[campo] = body[campo];
        }
        endereco.atualizadoEm = new Date().toISOString();

        res.json(endereco);

    } catch (err) {
        console.error('Erro ao consultar CEP', err.message);
        return res.status(502).json({ erro: ' erro ao consultar o serviço de CEP' });

    }


})

//DELETE

router.delete('/:id', (req, res) =>{
    const endereco = encontrar(req.params.id);
    if(!endereco) return res.status(404).json({ error: 'endereço não encontrado'});
    enderecos = enderecos.filter((e) => e.id !== endereco.id);
    res.status(204).send();
})

module.exports = router;