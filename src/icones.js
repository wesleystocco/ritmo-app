/* Biblioteca de ícones vetoriais (Lucide, licença ISC). Uma seleção com nomes
   em português fica no app; os 2.500+ ícones completos só carregam quando a
   pessoa abre "Ver todos" na escolha de ícone. */
import {
  Droplet, GlassWater, CupSoda, Coffee, Beer, Wine, Martini, Milk, Apple, Banana, Carrot, Salad, Pizza, Sandwich, Cookie, Candy, IceCreamCone, Croissant, Egg, Beef, Fish, Soup, Utensils, Cherry, Citrus,
  Moon, Bed, Sun, Sunrise, Sunset, Clock, AlarmClock, Hourglass, Timer, Calendar, CalendarCheck,
  Dumbbell, Bike, Footprints, PersonStanding, Activity, HeartPulse, Heart, Waves, Mountain, Trophy, Medal, Target, Flame, Zap,
  BookOpen, Book, Library, GraduationCap, NotebookPen, Pencil, PenTool, Brain, Lightbulb, Languages, Calculator, FlaskConical, Atom, Globe, Code, Laptop, Keyboard, FileText,
  Cigarette, CigaretteOff, Pill, Syringe, Stethoscope, Thermometer, ShieldCheck, Shield, Ban,
  Smartphone, Monitor, Tv, Gamepad2, Dice5, Puzzle, Headphones, Music, Guitar, Mic, Film, Camera, Palette, Brush,
  Smile, Frown, Meh, Laugh, Angry, Sparkles, Star, Leaf, Sprout, Flower2, TreePine, Cloud, CloudRain, Snowflake, Wind,
  Wallet, PiggyBank, Coins, Banknote, CreditCard, ShoppingCart, ShoppingBag, TrendingUp, TrendingDown,
  Users, User, MessageCircle, Phone, Mail, HandHeart, Dog, Cat, PawPrint, Baby,
  House, Sofa, ShowerHead, WashingMachine, Shirt, Car, Bus, Train, Plane, MapPin, Compass,
  Briefcase, ListTodo, SquareCheckBig, Rocket, Battery, BatteryLow, Eye, Glasses, Bath, Church, Scale,
} from 'lucide'

const C = (cat, l) => l.map(([n, ic, tags]) => ({ id: 'lu:' + n, n, ic, cat, tags }))
export const CATALOGO = [
  ...C('Comida e bebida', [['Droplet', Droplet, 'agua gota hidratacao'], ['GlassWater', GlassWater, 'copo agua'], ['CupSoda', CupSoda, 'refrigerante refri soda'], ['Coffee', Coffee, 'cafe cafeina xicara'], ['Beer', Beer, 'cerveja alcool'], ['Wine', Wine, 'vinho alcool'], ['Martini', Martini, 'drink bebida alcool'], ['Milk', Milk, 'leite'], ['Apple', Apple, 'maca fruta'], ['Banana', Banana, 'banana fruta'], ['Carrot', Carrot, 'cenoura legume verdura'], ['Salad', Salad, 'salada verdura saudavel'], ['Pizza', Pizza, 'pizza fast food'], ['Sandwich', Sandwich, 'lanche sanduiche'], ['Cookie', Cookie, 'biscoito doce'], ['Candy', Candy, 'doce bala acucar'], ['IceCreamCone', IceCreamCone, 'sorvete doce'], ['Croissant', Croissant, 'pao cafe da manha'], ['Egg', Egg, 'ovo proteina'], ['Beef', Beef, 'carne proteina'], ['Fish', Fish, 'peixe'], ['Soup', Soup, 'sopa'], ['Utensils', Utensils, 'refeicao comida almoco jantar'], ['Cherry', Cherry, 'fruta cereja'], ['Citrus', Citrus, 'laranja limao fruta vitamina']]),
  ...C('Sono e tempo', [['Moon', Moon, 'lua sono noite dormir'], ['Bed', Bed, 'cama sono dormir'], ['Sun', Sun, 'sol dia'], ['Sunrise', Sunrise, 'manha acordar'], ['Sunset', Sunset, 'tarde por do sol'], ['Clock', Clock, 'relogio hora tempo'], ['AlarmClock', AlarmClock, 'despertador alarme'], ['Hourglass', Hourglass, 'ampulheta tempo'], ['Timer', Timer, 'cronometro pomodoro'], ['Calendar', Calendar, 'calendario agenda'], ['CalendarCheck', CalendarCheck, 'agenda feito']]),
  ...C('Corpo e saúde', [['Dumbbell', Dumbbell, 'academia treino musculacao exercicio'], ['Bike', Bike, 'bicicleta pedal bike'], ['Footprints', Footprints, 'passos caminhada andar'], ['PersonStanding', PersonStanding, 'alongar postura corpo'], ['Activity', Activity, 'atividade cardio'], ['HeartPulse', HeartPulse, 'coracao saude batimento'], ['Heart', Heart, 'coracao amor'], ['Waves', Waves, 'natacao mar respirar'], ['Mountain', Mountain, 'trilha montanha'], ['Pill', Pill, 'remedio vitamina'], ['Syringe', Syringe, 'vacina injecao'], ['Stethoscope', Stethoscope, 'medico consulta'], ['Thermometer', Thermometer, 'febre temperatura'], ['Scale', Scale, 'balanca peso'], ['Bath', Bath, 'banho banheira'], ['ShowerHead', ShowerHead, 'banho chuveiro'], ['Eye', Eye, 'olhos visao'], ['Glasses', Glasses, 'oculos leitura']]),
  ...C('Estudo e trabalho', [['BookOpen', BookOpen, 'livro leitura estudo'], ['Book', Book, 'livro'], ['Library', Library, 'biblioteca'], ['GraduationCap', GraduationCap, 'faculdade formatura estudo'], ['NotebookPen', NotebookPen, 'caderno anotacao diario'], ['Pencil', Pencil, 'lapis escrever'], ['PenTool', PenTool, 'caneta desenho'], ['Brain', Brain, 'cerebro mente foco'], ['Lightbulb', Lightbulb, 'ideia lampada'], ['Languages', Languages, 'idioma ingles lingua'], ['Calculator', Calculator, 'calculadora matematica'], ['FlaskConical', FlaskConical, 'quimica ciencia laboratorio'], ['Atom', Atom, 'fisica ciencia'], ['Globe', Globe, 'mundo geografia'], ['Code', Code, 'programacao codigo'], ['Laptop', Laptop, 'notebook computador'], ['Keyboard', Keyboard, 'teclado digitar'], ['FileText', FileText, 'documento arquivo'], ['Briefcase', Briefcase, 'trabalho emprego'], ['ListTodo', ListTodo, 'tarefas lista'], ['SquareCheckBig', SquareCheckBig, 'feito concluido check'], ['Rocket', Rocket, 'projeto lancamento'], ['Target', Target, 'meta alvo objetivo']]),
  ...C('Hábitos', [['Cigarette', Cigarette, 'cigarro fumar nicotina tabaco vape'], ['CigaretteOff', CigaretteOff, 'parar de fumar sem cigarro'], ['Smartphone', Smartphone, 'celular redes sociais tela'], ['Monitor', Monitor, 'tela computador'], ['Tv', Tv, 'televisao serie'], ['Gamepad2', Gamepad2, 'jogo game videogame'], ['Dice5', Dice5, 'aposta dado sorte bet'], ['Ban', Ban, 'proibido nao parar'], ['Shield', Shield, 'protecao'], ['ShieldCheck', ShieldCheck, 'protegido limpo'], ['Flame', Flame, 'sequencia fogo streak'], ['Zap', Zap, 'energia energetico'], ['Battery', Battery, 'energia bateria'], ['BatteryLow', BatteryLow, 'cansaco cansado']]),
  ...C('Lazer e humor', [['Puzzle', Puzzle, 'quebra cabeca'], ['Headphones', Headphones, 'fone musica podcast'], ['Music', Music, 'musica'], ['Guitar', Guitar, 'violao guitarra instrumento'], ['Mic', Mic, 'cantar microfone'], ['Film', Film, 'filme cinema'], ['Camera', Camera, 'foto camera'], ['Palette', Palette, 'arte pintura desenho'], ['Brush', Brush, 'pintar pincel'], ['Smile', Smile, 'feliz humor'], ['Laugh', Laugh, 'rir risada'], ['Meh', Meh, 'neutro ok'], ['Frown', Frown, 'triste'], ['Angry', Angry, 'raiva bravo'], ['Sparkles', Sparkles, 'brilho magia'], ['Star', Star, 'estrela favorito'], ['Trophy', Trophy, 'trofeu conquista'], ['Medal', Medal, 'medalha']]),
  ...C('Natureza', [['Leaf', Leaf, 'folha natureza meditacao'], ['Sprout', Sprout, 'planta crescer'], ['Flower2', Flower2, 'flor jardim'], ['TreePine', TreePine, 'arvore natureza'], ['Cloud', Cloud, 'nuvem'], ['CloudRain', CloudRain, 'chuva'], ['Snowflake', Snowflake, 'frio neve'], ['Wind', Wind, 'vento respirar respiracao']]),
  ...C('Dinheiro', [['Wallet', Wallet, 'carteira gasto dinheiro'], ['PiggyBank', PiggyBank, 'cofrinho poupar economia'], ['Coins', Coins, 'moedas dinheiro'], ['Banknote', Banknote, 'dinheiro nota'], ['CreditCard', CreditCard, 'cartao compra'], ['ShoppingCart', ShoppingCart, 'compras mercado'], ['ShoppingBag', ShoppingBag, 'compras sacola'], ['TrendingUp', TrendingUp, 'subir crescer'], ['TrendingDown', TrendingDown, 'descer cair']]),
  ...C('Pessoas e casa', [['Users', Users, 'amigos pessoas social'], ['User', User, 'pessoa eu'], ['MessageCircle', MessageCircle, 'conversa mensagem'], ['Phone', Phone, 'ligacao telefone'], ['Mail', Mail, 'email'], ['HandHeart', HandHeart, 'gratidao ajudar voluntario'], ['Church', Church, 'igreja oracao fe'], ['Dog', Dog, 'cachorro pet passear'], ['Cat', Cat, 'gato pet'], ['PawPrint', PawPrint, 'pet animal'], ['Baby', Baby, 'bebe filho'], ['House', House, 'casa lar'], ['Sofa', Sofa, 'sofa descanso'], ['WashingMachine', WashingMachine, 'lavar roupa'], ['Shirt', Shirt, 'roupa'], ['Car', Car, 'carro dirigir'], ['Bus', Bus, 'onibus'], ['Train', Train, 'metro trem'], ['Plane', Plane, 'viagem aviao'], ['MapPin', MapPin, 'lugar local'], ['Compass', Compass, 'bussola explorar']]),
]
const REG = new Map(CATALOGO.map(x => [x.id, x.ic]))
export const noIcone = id => REG.get(id)
export const registrarIcone = (id, no) => { if (id && no && !REG.has(id)) REG.set(id, no) }
const sem = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
export function buscarIcones(q, todos) {
  const t = sem(q).trim()
  if (!t) return CATALOGO
  const ach = CATALOGO.filter(x => sem(x.tags + ' ' + x.n).includes(t))
  if (!todos) return ach
  const ja = new Set(ach.map(x => x.n))
  return [...ach, ...todos.filter(x => !ja.has(x.n) && sem(x.n).includes(t.replace(/\s+/g, '')))].slice(0, 240)
}
let todosP = null
export function carregarTodos() {
  todosP = todosP || import('lucide').then(m => Object.entries(m.icons).map(([n, ic]) => { registrarIcone('lu:' + n, ic); return { id: 'lu:' + n, n, ic, cat: 'Todos', tags: '' } }))
  return todosP
}
/* palpite de ícone pelo nome do contador */
export function iconePorNome(nome) {
  const t = sem(nome)
  for (const x of CATALOGO) if (x.tags.split(' ').some(w => w.length > 3 && t.includes(w))) return x.id
  return 'lu:Target'
}
