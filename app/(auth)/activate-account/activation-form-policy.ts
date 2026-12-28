export function extractActivationToken(fragment:string):string|null {
 const params=new URLSearchParams(fragment.startsWith("#")?fragment.slice(1):fragment);
 const tokens=params.getAll("token");
 return tokens.length===1&&/^[0-9a-f]{64}$/.test(tokens[0])&&Array.from(params.keys()).every(k=>k==="token")?tokens[0]:null;
}
export function validActivationName(value:string):boolean {
 const name=value.trim();
 return !!name&&name.length<=120&&!/[\r\n\x00]/.test(value);
}
export function validActivationPassword(password:string,confirmation:string):boolean {
 return Array.from(password).length>=15&&new TextEncoder().encode(password).length<=512&&!!password.trim()&&!password.includes("\0")&&password===confirmation;
}
export function activationError(status:number):string {
 if(status===429)return "Terlalu banyak percobaan. Tunggu beberapa saat sebelum mencoba kembali.";
 if(status===400)return "Link tidak valid, kedaluwarsa, sudah dipakai, atau data tidak sesuai. Jika akun sudah aktif, silakan login.";
 if(status===403)return "Akses aktivasi tidak diizinkan. Hubungi administrator.";
 if(status===503)return "Layanan aktivasi belum tersedia. Hubungi administrator.";
 return "Aktivasi belum terkonfirmasi. Coba login terlebih dahulu atau hubungi administrator.";
}
