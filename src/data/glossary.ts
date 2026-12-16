/** Glossário em linguagem simples para quem está começando no mundo das milhas. */
export const GLOSSARY = {
  pontos: { term: 'Pontos', text: 'O que o banco ou o cartão te dá quando você gasta (ex.: Esfera, Livelo). Eles ainda não são passagens: precisam ser transferidos para uma companhia aérea.' },
  milhas: { term: 'Milhas', text: 'A "moeda" da companhia aérea (ex.: LATAM Pass, Smiles). É com elas que você emite a passagem.' },
  transferencia: { term: 'Transferência', text: 'Passar pontos do banco para a companhia aérea. Depois de feita, não dá para desfazer.' },
  bonus: { term: 'Bônus de transferência', text: 'Promoção em que, ao transferir, você recebe milhas extras. Ex.: 80% de bônus transforma 10.000 pontos em 18.000 milhas.' },
  paridade: { term: 'Paridade', text: 'Quantos pontos viram 1 milha. "1:1" quer dizer 1 ponto = 1 milha.' },
  minimo: { term: 'Mínimo de transferência', text: 'Quantidade mínima de pontos que o programa exige para transferir de uma vez.' },
  cpm: { term: 'Custo do milheiro (CPM)', text: 'Quanto você pagou, em reais, por cada 1.000 pontos ou milhas. Quanto menor, melhor.' },
  valorMilheiro: { term: 'Valor do milheiro', text: 'Quanto cada 1.000 milhas "valem" em dinheiro na hora de emitir uma passagem. É uma estimativa que você pode ajustar.' },
  emissao: { term: 'Emissão', text: 'Comprar a passagem usando milhas (mais as taxas de embarque, pagas em dinheiro).' },
  clube: { term: 'Clube de pontos', text: 'Assinatura mensal que te dá uma quantidade fixa de pontos ou milhas todo mês.' },
  simulada: { term: 'Dado simulado', text: 'Número criado só para você testar cenários. Não é preço nem promoção real.' },
  estimada: { term: 'Dado estimado', text: 'Conta feita a partir de premissas que você pode mudar (ex.: valor do milheiro).' },
} as const

export type GlossaryKey = keyof typeof GLOSSARY
