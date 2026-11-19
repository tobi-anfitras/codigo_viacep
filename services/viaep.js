//INTERAÇÃO COM API VIAEP

function normalizarCep(cep){
    const limpo = String(cep || '').replace(/\D/g, '');
    return /^\d{8}$/.test(limpo) ? limpo : null;
}

//consulta o viaCEP https://viacep.com.br/ ou null 
//lança um erro se o serviço falhar
async function buscarCep(cep){
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    if(!resposta.ok) throw new Error('falha ao consultar o serviço de cep');

    const dados = await resposta.json();
    if(dados.error) return null;

    return{
      cep : dados.cep,
      logradouro : dados.logradouro,
      complemento : dados.complemento,
      bairro : dados.bairro,
      estado : dados.estado,
      regiao : dados.regiao,
      ibge : dados.ibge,
      gia : dados,
      ddd : dados,
    }

}
module.exports = { normalizarCep, buscarCep };
