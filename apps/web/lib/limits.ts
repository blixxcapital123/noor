export type Controls = { daily_limit_min: number | null; allowed_from: string | null; allowed_to: string | null };
const min = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
export function localClock(tz: string, now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, minutes: +p.hour * 60 + +p.minute };
}
/** null = pode assistir. A janela pode atravessar a meia-noite (ex.: 20:00–01:00). */
export function timeBlock(c: Controls | null | undefined, usedSeconds: number, nowMinutes: number): "daily_limit" | "outside_hours" | null {
  if (!c) return null;
  if (c.allowed_from && c.allowed_to) { const a = min(c.allowed_from), b = min(c.allowed_to); if (!(a <= b ? nowMinutes >= a && nowMinutes < b : nowMinutes >= a || nowMinutes < b)) return "outside_hours"; }
  return c.daily_limit_min != null && usedSeconds >= c.daily_limit_min * 60 ? "daily_limit" : null;
}
export const BLOCK_MESSAGE: Record<string, { title: string; text: string }> = {
  daily_limit: { title: "Por hoje foi muita aventura!", text: "O tempo de tela combinado para hoje terminou. Amanhã tem mais." }, outside_hours: { title: "Ainda não é hora da aventura", text: "Seu responsável escolheu outro horário para assistir." },
  bedtime: { title: "Agora é hora de dormir", text: "No modo hora de dormir, só as histórias calminhas ficam abertas." }, parental: { title: "Esta história está guardada", text: "Ela não está liberada para este perfil. Que tal escolher outra?" },
  too_many_streams: { title: "Muita gente assistindo ao mesmo tempo", text: "O limite de telas do seu plano foi atingido. Encerre outra tela ou peça ajuda a um responsável." }, subscription: { title: "Precisamos de um responsável", text: "A assinatura precisa de atenção antes de continuar." },
  remote_end: { title: "Sessão encerrada", text: "Um responsável encerrou esta sessão." }, device_revoked: { title: "Dispositivo desconectado", text: "Entre novamente para continuar." }, territory: { title: "Indisponível na sua região", text: "Esta história ainda não pode ser exibida no seu país." },
  no_video: { title: "Estamos preparando o vídeo", text: "Tente novamente em alguns minutos." }, network: { title: "A conexão tropeçou", text: "Verifique a internet e tente de novo." },
};
export const blockMessage = (r: string) => BLOCK_MESSAGE[r] ?? { title: "Esta história não está disponível", text: "Ela saiu do catálogo por enquanto. Tem muita coisa boa esperando por você." };
