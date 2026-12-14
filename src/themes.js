/* Temas: cada um muda cores, fonte e formato. Alguns se desbloqueiam com nível. */
export const THEMES = [
  { id: 'aurora', nome: 'Aurora', desc: 'Escuro, roxo e rosa (padrão)', nivel: 1, font: "'Outfit'", r: '22px', escuro: true,
    v: {bg: '#0E0F1F', card: '#171933', ink: '#EEF0FF', muted: '#9297C4', line: '#272A4D', acc: '#7C6BFF', accInk: '#FFFFFF', acc2: '#272358', gold: '#FFC857', gold2: '#3A3016', plum: '#FF6B9A', plum2: '#3F1E36', frame: '#07070F'} },
  { id: 'noite', nome: 'Noite', desc: 'Escuro azul, descansa os olhos', nivel: 1, font: "'Outfit'", r: '22px', escuro: true,
    v: {bg: '#0F141B', card: '#18202B', ink: '#ECEFF3', muted: '#8C96A3', line: '#28313D', acc: '#4F8CFF', accInk: '#FFFFFF', acc2: '#172A4A', gold: '#F2B84B', gold2: '#3A2E14', plum: '#9B8AE0', plum2: '#2A2545', frame: '#07090B'} },
  { id: 'amoled', nome: 'Preto total', desc: 'Tela preta, economiza bateria', nivel: 1, font: "'Manrope'", r: '18px', escuro: true,
    v: {bg: '#000000', card: '#0F0F11', ink: '#F4F4F5', muted: '#8A8A93', line: '#232327', acc: '#FFFFFF', accInk: '#000000', acc2: '#1C1C1F', gold: '#FFD166', gold2: '#2A2410', plum: '#A78BFA', plum2: '#221B36', frame: '#000000'} },
  { id: 'neon', nome: 'Neon', desc: 'Preto com verde-limão elétrico', nivel: 1, font: "'Chakra Petch'", r: '10px', escuro: true,
    v: {bg: '#0B0D0A', card: '#141811', ink: '#F1F7E9', muted: '#97A38A', line: '#263020', acc: '#C6FF3D', accInk: '#0B0D0A', acc2: '#26330F', gold: '#FFD23F', gold2: '#33290A', plum: '#3DDCFF', plum2: '#0E2C33', frame: '#030402'} },
  { id: 'vinho', nome: 'Vinho', desc: 'Escuro quente, vermelho profundo', nivel: 1, font: "'Fraunces'", r: '20px', escuro: true,
    v: {bg: '#170C10', card: '#231419', ink: '#F8ECEF', muted: '#B08F98', line: '#3A222A', acc: '#FF4D6D', accInk: '#FFFFFF', acc2: '#4A1724', gold: '#FFB86B', gold2: '#3B2513', plum: '#C77DFF', plum2: '#2E1A3D', frame: '#0A0507'} },
  { id: 'cafe', nome: 'Café', desc: 'Marrom escuro e caramelo', nivel: 1, font: "'Outfit'", r: '22px', escuro: true,
    v: {bg: '#16110E', card: '#211A15', ink: '#F5ECE4', muted: '#A8988A', line: '#352A22', acc: '#D9A066', accInk: '#1A120C', acc2: '#3A2A1C', gold: '#E8C468', gold2: '#3A3018', plum: '#8FB8DE', plum2: '#1C2A38', frame: '#0A0806'} },
  { id: 'oceano', nome: 'Oceano', desc: 'Azul fresco e limpo', nivel: 1, font: "'Manrope'", r: '20px', escuro: false,
    v: {bg: '#E8F1F5', card: '#FFFFFF', ink: '#0E2A38', muted: '#5D7682', line: '#D2E1E8', acc: '#0D6E8C', accInk: '#FFFFFF', acc2: '#D4EAF2', gold: '#E39B2D', gold2: '#FCEFD9', plum: '#3E4C9A', plum2: '#E3E6F6', frame: '#C9DCE4'} },
  { id: 'nuvem', nome: 'Nuvem', desc: 'Claro, branco e azul-violeta', nivel: 1, font: "'Inter'", r: '18px', escuro: false,
    v: {bg: '#F5F6FB', card: '#FFFFFF', ink: '#14162B', muted: '#6B6F8E', line: '#E3E5F0', acc: '#5B5BF6', accInk: '#FFFFFF', acc2: '#E6E6FE', gold: '#F5A524', gold2: '#FDF0D9', plum: '#E2457A', plum2: '#FBE3EC', frame: '#E4E6F2'} },
  { id: 'sakura', nome: 'Sakura', desc: 'Rosa claro e delicado', nivel: 1, font: "'Nunito'", r: '26px', escuro: false,
    v: {bg: '#FFF3F6', card: '#FFFFFF', ink: '#33141F', muted: '#946A78', line: '#F6DCE4', acc: '#E2457A', accInk: '#FFFFFF', acc2: '#FCDDE7', gold: '#F0A030', gold2: '#FDEBD3', plum: '#7A5AF8', plum2: '#ECE6FE', frame: '#F6DDE5'} },
  { id: 'papel', nome: 'Papel', desc: 'Preto e branco, zero distração', nivel: 1, font: "'IBM Plex Sans'", r: '10px', escuro: false,
    v: {bg: '#FFFFFF', card: '#FFFFFF', ink: '#111111', muted: '#6B6B6B', line: '#E2E2E2', acc: '#111111', accInk: '#FFFFFF', acc2: '#F0F0F0', gold: '#111111', gold2: '#F0F0F0', plum: '#111111', plum2: '#F0F0F0', frame: '#E9E9E9'} },
  { id: 'floresta', nome: 'Floresta', desc: 'Calmo, papel e verde', nivel: 1, font: "'Outfit'", r: '22px', escuro: false,
    v: {bg: '#F4EFE6', card: '#FFFCF7', ink: '#1E1A15', muted: '#776D61', line: '#E6DDCF', acc: '#2E6B5A', accInk: '#FFFFFF', acc2: '#DDEBE4', gold: '#D9962B', gold2: '#FBEFD8', plum: '#56467F', plum2: '#ECE7F5', frame: '#E4DCCD'} },
  { id: 'areia', nome: 'Areia', desc: 'Bege quente e terracota', nivel: 1, font: "'Fraunces'", r: '24px', escuro: false,
    v: {bg: '#F6EFE6', card: '#FFFBF6', ink: '#2B1D14', muted: '#866F5E', line: '#EADDCD', acc: '#C2562F', accInk: '#FFFFFF', acc2: '#F6DDD0', gold: '#D99A2B', gold2: '#FAEBD0', plum: '#3F6B8C', plum2: '#DDE8F0', frame: '#EBDFCF'} },
  { id: 'arcade', nome: 'Arcade', desc: 'Neon de fliperama', nivel: 2, font: "'Chakra Petch'", r: '6px', escuro: true,
    v: {bg: '#0E0B22', card: '#181440', ink: '#F5F2FF', muted: '#A59ED6', line: '#2D2766', acc: '#FF3EA5', accInk: '#FFFFFF', acc2: '#3A1640', gold: '#FFE14D', gold2: '#3B3414', plum: '#33D6FF', plum2: '#0F3342', frame: '#05040F'} },
  { id: 'sol', nome: 'Pôr do sol', desc: 'Quente, laranja e vinho', nivel: 2, font: "'Fraunces'", r: '26px', escuro: false,
    v: {bg: '#FFF0E4', card: '#FFF9F3', ink: '#2A170F', muted: '#8A6656', line: '#F1D9C8', acc: '#D9481F', accInk: '#FFFFFF', acc2: '#FBDCCF', gold: '#E0A21B', gold2: '#FCEBC4', plum: '#6B2D5C', plum2: '#F1DDE9', frame: '#F2D3BD'} },
  { id: 'lavanda', nome: 'Lavanda', desc: 'Suave e acolhedor', nivel: 3, font: "'Nunito'", r: '28px', escuro: false,
    v: {bg: '#F3F0FA', card: '#FFFFFF', ink: '#221B36', muted: '#776E91', line: '#E3DDF2', acc: '#6A4FB3', accInk: '#FFFFFF', acc2: '#E6DEF7', gold: '#E0A23B', gold2: '#FBEFD8', plum: '#B8487A', plum2: '#F6E1EB', frame: '#DCD5EE'} },
  { id: 'galaxia', nome: 'Galáxia', desc: 'Azul-marinho com dourado', nivel: 4, font: "'Manrope'", r: '22px', escuro: true,
    v: {bg: '#0A0F24', card: '#121A38', ink: '#EAF0FF', muted: '#8A97C2', line: '#222D55', acc: '#FFC857', accInk: '#1A1400', acc2: '#3A3218', gold: '#FF8FAB', gold2: '#3D1F2A', plum: '#6EE7F9', plum2: '#123542', frame: '#04060F'} },
]
export const themeById = id => THEMES.find(t => t.id === id) || THEMES[0]
export function themeStyle(t, prefs) {
  const st = { '--display': `${t.font}, system-ui, sans-serif`, '--r': t.r, '--fs': prefs.texto === 'grande' ? '17px' : '15px' }
  for (const [k, v] of Object.entries(t.v)) st['--' + k.replace(/[A-Z0-9]/g, c => '-' + c.toLowerCase())] = v
  return st
}
