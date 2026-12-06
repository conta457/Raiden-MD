import {randomInt,createHash} from 'node:crypto';
const clean=(s,n=150)=>String(s??'').replace(/[\p{Cc}\p{Cf}]/gu,' ').trim().slice(0,n);
const fold=s=>clean(s,500).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ');
const group={group:true}, admin={group:true,admin:true};
const choose=a=>a[randomInt(a.length)];
const questions=[['Qual planeta é conhecido como planeta vermelho?','marte'],['Quantos lados tem um octógono?','8'],['Qual é a capital do Brasil?','brasilia'],['Qual é o resultado de 8 × 7?','56'],['Qual é o maior oceano da Terra?','pacifico'],['Qual é o idioma oficial do Brasil?','portugues']];
const prompts=['Qual habilidade você gostaria de aprender?','Qual filme você recomendaria ao grupo?','Qual invenção facilitaria seu dia?','Qual lugar você gostaria de conhecer?','Qual jogo você mais gosta de jogar?'];
export function createRepeatGuard({max=2000,window=30000}={}){
 const entries=new Map();return {hit(chat,user,text,limit=3,now=Date.now()){
  const value=fold(text);if(value.length<4)return false;
  const key=`${chat}:${user}`,hash=createHash('sha256').update(value).digest('hex');
  const old=entries.get(key), count=old&&old.hash===hash&&now-old.at<window?old.count+1:1;
  entries.delete(key);entries.set(key,{hash,count,at:now});while(entries.size>max)entries.delete(entries.keys().next().value);
  return count===limit;
 }};
}
export function addIndependent({add,commands,config}){
 const p=config.prefix,put=(n,cat,d,run,o={})=>{if(commands.has(n))throw Error('Comando repetido: '+n);add(n,cat,d,run,o);};
 const set=(c,k,v)=>c.store.setGroup(c.chat,k,v),get=c=>c.store.group(c.chat);
 const games=new Map();
 put('quizgeral','fun','Pergunta de conhecimentos gerais',c=>{const q=choose(questions),key=c.chat+':'+c.user;games.delete(key);games.set(key,{q,at:Date.now()});while(games.size>500)games.delete(games.keys().next().value);return c.reply(`${q[0]}\n${p}quizresposta sua resposta`);});
 put('quizresposta','fun','Responder ao quiz geral',c=>{const k=c.chat+':'+c.user,e=games.get(k);if(!e||Date.now()-e.at>180000){games.delete(k);return c.reply(`Nenhum quiz ativo. Use ${p}quizgeral.`);}if(!c.arg)return c.reply('Digite sua resposta.');games.delete(k);return c.reply(fold(c.arg)===fold(e.q[1])?'Acertou! 🎉':`Resposta: ${e.q[1]}.`);});
 put('perguntadodia','fun','Sortear uma pergunta para conversar',c=>c.reply(choose(prompts)));
 put('desafiocriativo','fun','Sortear um desafio criativo',c=>c.reply(choose(['Invente um nome para um planeta.','Escreva uma história em três frases.','Descreva uma cidade imaginária.','Crie um personagem com um talento especial.'])));
 put('curiosidade','fun','Uma curiosidade de ciência ou cultura',c=>c.reply(choose(['A luz do Sol leva cerca de oito minutos para chegar à Terra.','Polvos têm três corações.','O português é língua oficial de vários países.','O gelo flutua porque é menos denso que a água líquida.'])));
 put('jogodetres','fun','Desafio de três palavras',c=>c.reply(`Faça uma frase com: ${choose(['lua, relógio, café','livro, chuva, estrada','estrela, janela, música','flor, vento, mapa'])}.`));
 if(!commands.has('jokenpo'))put('jokenpo','fun','Pedra, papel ou tesoura',c=>{const a=['pedra','papel','tesoura'],i=a.indexOf(fold(c.arg));if(i<0)return c.reply(`Use ${p}jokenpo pedra/papel/tesoura`);const j=randomInt(3);return c.reply(`Bot: ${a[j]}\n${i===j?'Empate.':(i-j+3)%3===1?'Você venceu!':'Bot venceu.'}`);});
 if(commands.has('jokenpo'))commands.get('jokenpo').category='fun';
 put('antispam','security','Avisar sobre mensagens repetidas',c=>{const x=c.args[0];if(!['on','off'].includes(x))return c.reply(`Antispam: ${get(c).antiRepeat?'ativo':'desligado'}\n${p}antispam on/off`);set(c,'antiRepeat',x==='on');return c.reply(`Antispam ${x==='on'?'ativado':'desativado'}.`);},admin);
 put('limitespam','security','Definir limite de repetições (3 a 8)',c=>{const n=Number(c.args[0]);if(!Number.isInteger(n)||n<3||n>8)return c.reply(`Limite atual: ${get(c).repeatLimit||3}\n${p}limitespam 4`);set(c,'repeatLimit',n);return c.reply(`Limite: ${n} mensagens iguais em sequência.`);},admin);
 put('spamstatus','security','Consultar proteção contra repetição',c=>c.reply(`Antispam: ${get(c).antiRepeat?'ativo':'desligado'}\nLimite: ${get(c).repeatLimit||3}\nJanela: 30 segundos. Apenas aviso.`),group);
 put('checkgrupo','adm','Checklist de configuração do grupo',async c=>{const g=get(c),m=await c.metadata();return c.reply(`Checklist do grupo\n${clean(m.subject,60)}\n${c.botAdmin?'✓':'○'} Bot administrador\n${g.antilink?'✓':'○'} Anti-link\n${g.antiflood?'✓':'○'} Anti-flood\n${g.antiRepeat?'✓':'○'} Antispam\n${g.welcome?'✓':'○'} Boas-vindas\n${g.adminAlerts!==false?'✓':'○'} Avisos de cargos\n${g.requestAlerts!==false?'✓':'○'} Solicitações\n${p}paineladm · Configurações`);},admin);
 put('setboaspraticas','adm','Salvar orientações de convivência',c=>{const t=clean(c.arg,600);if(!t)return c.reply(`Use ${p}setboaspraticas texto`);set(c,'goodPractices',t);return c.reply('Orientações salvas.');},admin);
 put('boaspraticas','normal','Consultar orientações de convivência',c=>c.reply(get(c).goodPractices||'Respeite as regras e os demais membros.'),group);
 put('plantao','adm','Cadastrar horário de atendimento da administração',c=>{const t=clean(c.arg,120);if(!t)return c.reply(`Use ${p}plantao segunda a sexta, 18h–20h`);set(c,'adminHours',t);return c.reply('Horário registrado.');},admin);
 put('atendimento','normal','Consultar horário de atendimento do grupo',c=>c.reply(get(c).adminHours||'Não há horário de atendimento definido.'),group);
 put('resumogrupo','normal','Consultar resumo público do grupo',async c=>{const m=await c.metadata(),g=get(c);return c.reply(`${clean(m.subject,70)}\nMembros: ${m.participants?.length||0}\nMensagens: ${m.announce?'Administradores':'Todos'}\nTema: ${clean(g.currentTopic||'Não definido',100)}\n${p}regras · ${p}guiagp`);},group);
 put('resetantispam','security','Restaurar o limite de repetição',c=>{if(c.arg!=='confirmar')return c.reply(`Use ${p}resetantispam confirmar`);set(c,'repeatLimit',3);return c.reply('Limite restaurado. A proteção mantém seu estado.');},admin);
const pets=['raposa','gato','coruja','dragao'];
put('petadotar','games','Adotar um pet virtual',c=>{const u=c.store.user(c.user);if(u.pet14)return c.reply(`Você já tem um pet. Use ${p}petver.`);const kind=fold(c.arg);if(!pets.includes(kind))return c.reply(`Escolha: ${pets.join(', ')}. Ex.: ${p}petadotar gato`);c.store.setUser(c.user,{...u,pet14:{kind,name:kind,level:1,lastCare:0}});return c.reply(`Você adotou um ${kind}!`);});
put('petver','games','Consultar seu pet virtual',c=>{const x=c.store.user(c.user).pet14;return c.reply(x?`${x.name} · ${x.kind}\nNível ${x.level}`:`Use ${p}petadotar gato.`);});
put('petnome','games','Personalizar nome do pet',c=>{const u=c.store.user(c.user),n=clean(c.arg,25);if(!u.pet14||!n)return c.reply(`Adote um pet e use ${p}petnome nome.`);c.store.setUser(c.user,{...u,pet14:{...u.pet14,name:n}});return c.reply('Nome atualizado.');});
put('petcuidar','games','Cuidar do pet virtual uma vez ao dia',c=>{const u=c.store.user(c.user),x=u.pet14;if(!x)return c.reply(`Use ${p}petadotar gato.`);if(Date.now()-x.lastCare<86400000)return c.reply('Seu pet já recebeu cuidados hoje.');c.store.setUser(c.user,{...u,pet14:{...x,level:Math.min(100,x.level+1),lastCare:Date.now()}});return c.reply('Seu pet recebeu cuidados e ganhou experiência.');});
put('petajuda','games','Como brincar com seu pet',c=>c.reply(`${p}petadotar gato\n${p}petnome nome\n${p}petver\n${p}petcuidar`));
}
