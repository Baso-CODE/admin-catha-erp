export type DatePickerKind = "date" | "month" | "datetime-local";
export function parseDateOnly(raw: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return;
  const [y,m,d]=raw.split("-").map(Number);
  const result=new Date(2000,0,1,12);
  result.setFullYear(y,m-1,d);
  return y>=1&&y<=9999&&result.getFullYear()===y&&result.getMonth()===m-1&&result.getDate()===d?result:undefined;
}
export function dateOnly(date: Date): string {
  return `${String(date.getFullYear()).padStart(4,"0")}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}
export function pickerDate(value:string,kind:DatePickerKind) {return parseDateOnly(kind==="month"?`${value}-01`:value.slice(0,10));}
export function selectDay(date:Date,kind:DatePickerKind,previous:string):string {
  const day=dateOnly(date);
  if(kind==="month")return day.slice(0,7);
  if(kind==="datetime-local")return `${day}T${/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(previous)?previous.slice(11):"00:00"}`;
  return day;
}
export function todayJakarta(now=new Date()):string {
  const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  return ["year","month","day"].map(k=>p.find(x=>x.type===k)?.value).join("-");
}
export function validPickerValue(value:string,kind:DatePickerKind):boolean {
  if(kind==="month")return /^\d{4}-\d{2}$/.test(value)&&!!pickerDate(value,kind);
  if(kind==="date")return !!parseDateOnly(value);
  return /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?$/.test(value)&&!!pickerDate(value,kind);
}
export function valueError(value:string,kind:DatePickerKind,min?:string,max?:string,required=false):string {
  if(!value)return required?"Tanggal wajib diisi.":"";
  if(!validPickerValue(value,kind))return "Tanggal atau waktu tidak valid.";
  if(min&&validPickerValue(min,kind)&&value<min)return "Tanggal sebelum batas minimum.";
  if(max&&validPickerValue(max,kind)&&value>max)return "Tanggal setelah batas maksimum.";
  return "";
}
