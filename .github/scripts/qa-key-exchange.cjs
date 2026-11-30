const fs=require("fs"),crypto=require("crypto"),{execFileSync}=require("child_process");
const repo=process.env.GITHUB_REPOSITORY,runId=process.env.GITHUB_RUN_ID,branch="native-qa-"+runId;
if(process.argv[2]==="create"){
 const {publicKey,privateKey}=crypto.generateKeyPairSync("rsa",{modulusLength:3072,publicKeyEncoding:{type:"spki",format:"pem"},privateKeyEncoding:{type:"pkcs8",format:"pem"}});
 const nonce=crypto.randomBytes(16).toString("hex");
 fs.writeFileSync("/tmp/qa-private.pem",privateKey,{mode:0o600});
 fs.writeFileSync("/tmp/qa-nonce",nonce,{mode:0o600});
 execFileSync("gh",["api","repos/"+repo+"/git/refs","-X","POST","-f","ref=refs/heads/"+branch,"-f","sha="+process.env.GITHUB_SHA],{stdio:"ignore"});
 const publicDocument={runId,nonce,publicKey};
 const body={message:"Temporary public key for authenticated native QA",branch,content:Buffer.from(JSON.stringify(publicDocument)).toString("base64")};
 execFileSync("gh",["api","repos/"+repo+"/contents/.qa/public.json","-X","PUT","--input","-"],{input:JSON.stringify(body),stdio:["pipe","ignore","pipe"]});
 console.log("Public-key exchange ready on "+branch);
}else{
 try{
  const payload=JSON.parse(fs.readFileSync("/tmp/qa-cipher.json","utf8"));
  const plain=crypto.privateDecrypt({key:fs.readFileSync("/tmp/qa-private.pem"),padding:crypto.constants.RSA_PKCS1_OAEP_PADDING,oaepHash:"sha256"},Buffer.from(payload.ciphertext,"base64"));
  const auth=JSON.parse(plain.toString("utf8"));
  if(auth.runId!==runId||auth.nonce!==fs.readFileSync("/tmp/qa-nonce","utf8")||typeof auth.password!=="string"||!/^\d+$/.test(auth.password))throw Error("Invalid envelope");
  fs.writeFileSync("/tmp/qa-auth.json",JSON.stringify({password:auth.password}),{mode:0o600});
  plain.fill(0);
  console.log("One-run credentials decrypted; no credentials written to artifacts.");
 }catch{console.error("Credential envelope verification failed.");process.exit(1)}
}
