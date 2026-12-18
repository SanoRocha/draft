// Dados do Draft 2027 - Liga Sorvetes Brisa
//
// REGRAS
// - 48 jogadores, 12 potes de 4, 4 capitães, 12 jogadores por time.
// - O draft vai do Pote 12 (Gente Boa) ao Pote 01 (Craques).
// - Cada capitão escolhe 1 jogador por pote.
// - O draft é dividido em 3 terços de 4 potes. Antes de cada terço, um sorteio
//   (feito manualmente, fora do sistema) define as posições 1, 2, 3 e 4 dos capitães,
//   que são informadas na tela.
// - Dentro do terço a ordem muda a cada pote, sempre seguindo o PADRAO abaixo.
// - O capitão já ocupa a vaga do seu próprio pote (não escolhe nesse pote).

const PATHS = {
  images: "assets/images",
  icons: "assets/icons",
  graphs: "assets/graphs",
};

const CONFIG = {
  titulo: "DRAFT 2027",
  liga: "LIGA SORVETES BRISA",
  potesPorTerco: 4,
  modoEstrito: true, // true = só aceita o pick do capitão da vez, no pote da vez
  campo: `${PATHS.images}/campocomreservas.png`,
  posicaoCapitao: { x: 50, y: 50 }, // posição inicial do capitão no campo (em %)
};

// Ordem de escolha em cada pote do terço, usando as posições sorteadas (1 a 4).
// Linha 1 = 1º pote do terço, linha 2 = 2º pote, etc.
const PADRAO = [
  [1, 2, 3, 4], // 1º pote: segue a ordem do sorteio
  [4, 3, 2, 1], // 2º pote: inverte tudo (quem foi primeiro vai para o fim)
  [3, 4, 1, 2], // 3º pote: as duplas do meio assumem a frente
  [2, 1, 4, 3], // 4º pote: cada dupla troca de lugar entre si
];

// Capitães e times (o nome do capitão deve ser igual ao do atleta na lista de potes)
const TIMES = [
  { id: "t1", capitao: "Giulio",   nome: "Atos FC",       cor: "#e4b43c" },
  { id: "t2", capitao: "Davi",     nome: "Monster Black", cor: "#3c8ee4" },
  { id: "t3", capitao: "Gislando", nome: "Real Aguia",    cor: "#e45a3c" },
  { id: "t4", capitao: "Karllin",  nome: "Atalaias SC",   cor: "#3ce48a" },
];

// FOTOS: são recortadas da própria arte do pote (sem gerar arquivos novos).
// Valores em fração da imagem (0 a 1):
//   x  = centro horizontal das fotos (em relação à largura)
//   ys = centro vertical de cada uma das 4 fotos (em relação à altura)
//   r  = raio do recorte (em relação à largura)
// Se alguma foto ficar desalinhada, ajuste o "x" do pote ou o "ys"/"r" abaixo.
const RECORTE = {
  ys: [0.403, 0.557, 0.715, 0.873],
  r: 0.078,
};

const POTES = [
  { numero: 1, nome: "Craques", imagem: `${PATHS.images}/craques.png`, x: 0.174, atletas: ["João Filho", "Northon Filho", "Saul", "Esaú"] },
  { numero: 2, nome: "Protagonistas", imagem: `${PATHS.images}/protagonistas.png`, x: 0.168, atletas: ["Giulio", "Anderson", "Guilherme Vilanova", "Pedro Lucas"] },
  { numero: 3, nome: "Decisivos", imagem: `${PATHS.images}/decisivos.png`, x: 0.170, atletas: ["Welerson", "Jhone", "Diego Guerra", "Victor"] },
  { numero: 4, nome: "Diferenciados", imagem: `${PATHS.images}/diferenciados.png`, x: 0.172, atletas: ["Lucas Tito", "Renato", "Joesley", "Filipe"] },
  { numero: 5, nome: "Versáteis", imagem: `${PATHS.images}/versateis.png`, x: 0.172, atletas: ["Isac Moreira", "Brendo", "Marciel", "Davi"] },
  { numero: 6, nome: "Talentosos", imagem: `${PATHS.images}/talentosos.png`, x: 0.165, atletas: ["Samuel", "Emanuel", "Beethoven", "Cesar"] },
  { numero: 7, nome: "Seguros", imagem: `${PATHS.images}/seguros.png`, x: 0.163, atletas: ["Pedro Jr.", "Rafael Mineiro", "Victor Hugo", "Gislando"] },
  { numero: 8, nome: "Feijão com Arroz", imagem: `${PATHS.images}/feijaocomarroz.png`, x: 0.158, atletas: ["Eliel", "Junior Lemos", "Northon", "Alysson"] },
  { numero: 9, nome: "Operários", imagem: `${PATHS.images}/operarios.png`, x: 0.157, atletas: ["Cláudio", "Cryslan", "Jasson", "Diego Victor"] },
  { numero: 10, nome: "Esforçados da Defesa", imagem: `${PATHS.images}/esforcadosnadefesa.png`, x: 0.164, atletas: ["Guilherme Matos", "Raidom", "Sano", "Obama"] },
  { numero: 11, nome: "Esforçados do Ataque", imagem: `${PATHS.images}/esforcadosnoataque.png`, x: 0.159, atletas: ["Martuzalem", "Daniel", "Euller", "Juarez"] },
  { numero: 12, nome: "Gente Boa", imagem: `${PATHS.images}/genteboa.png`, x: 0.148, atletas: ["Chabigol", "Isac Fialho", "Well", "Karllin"] },
];

// Ordem em que os potes são sorteados no draft: do 12 ao 01
const ORDEM_POTES = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
