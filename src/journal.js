export const journalKey='mnkiswan-journal-v1'

export function visit(raw,day){
  const last=raw==null?{}:JSON.parse(raw)??{}
  if(typeof last!=='object'||Array.isArray(last))throw Error('Invalid journal')
  return {...last,opens:(last.opens||0)+1,days:(last.days||0)+(last.day===day?0:1),day}
}
