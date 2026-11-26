
const express = require('express');
const { normalizarCep, buscarCep } = require('../services/viacep');
const pool = require('../config');

const router = express.Router();

const CAMPOS_EDITAVEIS = [
  'nome',
  'numero',
  'complemento',
  'logradouro',
  'bairro',
  'cidade',
  'estado'
];

// READ - listar endereços
router.get('/', async (req, res) => {
  try {
    const { cidade, estado } = req.query;

    let sql = 'SELECT * FROM enderecos WHERE 1=1';
    const valores = [];

    if (cidade) {
      valores.push(cidade);
      sql += ` AND LOWER(cidade) = LOWER($${valores.length})`;
    }

    if (estado) {
      valores.push(estado);
      sql += ` AND LOWER(estado) = LOWER($${valores.length})`;
    }

    sql += ' ORDER BY id ASC';

    const resultado = await pool.query(sql, valores);

    res.json(resultado.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao listar endereços.' });
  }
});

// READ - buscar por ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const resultado = await pool.query(
      'SELECT * FROM enderecos WHERE id = $1',
      [id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        erro: 'Endereço não encontrado.'
      });
    }

    res.json(resultado.rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar endereço.' });
  }
});

// CREATE - cadastrar endereço
router.post('/', async (req, res) => {
  const {
    cep,
    nome = '',
    numero = '',
    complemento = ''
  } = req.body || {};

  const cepLimpo = normalizarCep(cep);

  if (!cepLimpo) {
    return res.status(400).json({
      erro: 'CEP inválido. Informe 8 dígitos.'
    });
  }

  try {
    // Consulta a API externa
    const dadosCep = await buscarCep(cepLimpo);

    if (!dadosCep) {
      return res.status(404).json({
        erro: 'CEP não encontrado.'
      });
    }

    // Salva os dados no PostgreSQL
    const resultado = await pool.query(
  `INSERT INTO enderecos
  (id, nome, cep, numero, complemento, logradouro, bairro, cidade, estado)
  OVERRIDING SYSTEM VALUE
  VALUES (
    proximo_id_endereco(),
    $1, $2, $3, $4, $5, $6, $7, $8
  )
  RETURNING *`,
  [
    nome,
    cepLimpo,
    numero,
    complemento,
    dadosCep.logradouro || '',
    dadosCep.bairro || '',
    dadosCep.cidade || dadosCep.localidade || '',
    dadosCep.estado || dadosCep.uf || ''
  ]
);

    res.status(201).json(resultado.rows[0]);

  } catch (err) {
    console.error('Erro ao cadastrar endereço:', err);

    res.status(500).json({
      erro: 'Erro ao cadastrar endereço.'
    });
  }
});

// UPDATE - atualizar endereço
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const body = req.body || {};

  try {
    // Verifica se o endereço existe
    const busca = await pool.query(
      'SELECT * FROM enderecos WHERE id = $1',
      [id]
    );

    if (busca.rows.length === 0) {
      return res.status(404).json({
        erro: 'Endereço não encontrado.'
      });
    }

    const endereco = busca.rows[0];
    const atualizacoes = { ...body };

    // Se o CEP mudar, consulta novamente o ViaCEP
    if (body.cep !== undefined) {
      const cepLimpo = normalizarCep(body.cep);

      if (!cepLimpo) {
        return res.status(400).json({
          erro: 'CEP inválido. Informe 8 dígitos.'
        });
      }

      if (cepLimpo !== endereco.cep.replace(/\D/g, '')) {
        const dadosCep = await buscarCep(cepLimpo);

        if (!dadosCep) {
          return res.status(404).json({
            erro: 'CEP não encontrado.'
          });
        }

        atualizacoes.cep = cepLimpo;
        atualizacoes.logradouro = dadosCep.logradouro || '';
        atualizacoes.bairro = dadosCep.bairro || '';
        atualizacoes.cidade = dadosCep.cidade || dadosCep.localidade || '';
        atualizacoes.estado = dadosCep.estado || dadosCep.uf || '';
      }
    }

    // Monta o UPDATE somente com campos permitidos
    const campos = [...CAMPOS_EDITAVEIS, 'cep'];
    const valores = [];
    const sets = [];

    for (const campo of campos) {
      if (atualizacoes[campo] !== undefined) {
        valores.push(atualizacoes[campo]);
        sets.push(`${campo} = $${valores.length}`);
      }
    }

    if (sets.length === 0) {
      return res.status(400).json({
        erro: 'Nenhum campo válido para atualizar.'
      });
    }

    valores.push(id);

    const sql = `
      UPDATE enderecos
      SET ${sets.join(', ')}
      WHERE id = $${valores.length}
      RETURNING *
    `;

    const resultado = await pool.query(sql, valores);

    res.json(resultado.rows[0]);

  } catch (err) {
    console.error('Erro ao atualizar endereço:', err);

    res.status(500).json({
      erro: 'Erro ao atualizar endereço.'
    });
  }
});

// DELETE - excluir endereço
router.delete('/:id', async (req, res) => {
  try {
    const resultado = await pool.query(
      'DELETE FROM enderecos WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        erro: 'Endereço não encontrado.'
      });
    }

    res.status(204).send();

  } catch (err) {
    console.error(err);

    res.status(500).json({
      erro: 'Erro ao excluir endereço.'
    });
  }
});

module.exports = router;
