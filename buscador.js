/* Buscador de Paladear. Lo usan la tienda y la lista de precios, y el mismo archivo está
   en la mayorista: si se cambia uno, copiarlo en la otra (y subir el ?v= donde se lo carga).

   palBuscar(lista, texto, campos) -> {prods, exacta}
   campos(p) -> {nombre, marca, rubro, envase, sellos:['sintacc',…]}
   exacta=false quiere decir que no hubo coincidencia completa y se muestra lo más parecido. */
(function(){
  function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,' ').replace(/\s+/g,' ').trim();}

  var VACIAS={DE:1,DEL:1,LA:1,EL:1,LOS:1,LAS:1,UN:1,UNA:1,Y:1,O:1,CON:1,EN:1,X:1,POR:1,PARA:1,AL:1};

  /* Pedidos que se responden con el sello del producto, además del nombre. */
  var SELLOS=[
    ['sintacc',/\b(?:SIN (?:GLUTEN|TACC?)|LIBRE DE GLUTEN|GLUTEN FREE|(?:APT[OA]S? (?:PARA )?)?CELIAC[OA]S?|CELIAQUIA|TACC)\b/g,/SIN TACC|SIN GLUTEN|LIBRE DE GLUTEN/],
    ['sinazucar',/\b(?:SIN AZUCAR(?:ES)?|SUGAR FREE)\b/g,/SIN AZUCAR/],
    ['vegano',/\bVEGAN[OA]S?\b/g,/VEGAN/],
    ['organico',/\bORGANIC[OA]S?\b/g,/ORGANIC/],
    ['proteico',/\bPROTEIC[OA]S?\b/g,/PROTE(?:IC|IN)/]
  ];

  /* Otras formas de llamar a lo mismo: [lo que se escribe, cómo está en la tienda]. */
  var OTROS=[
    [/\bPASAS? DE UVA\b/g,'PASAS'],[/\b(?:CUS CUS|COUS COUS|COUSCOUS)\b/g,'CUSCUS'],
    [/\bSAL ROSA(?:DA)?\b/g,'SAL HIMALAYA'],[/\b(?:SEMILLAS? DE )?(?:LINAZAS?|FLAX)\b/g,'SEMILLA LINO'],[/\bAJONJOLI\b/g,'SESAMO'],
    [/\b(?:CACAHUATES?|CACAHUETES?)\b/g,'MANI'],[/\bANACARDOS?\b/g,'CAJU'],[/\bCRANBERR(?:Y|IES)\b/g,'ARANDANOS'],
    [/\b(?:FRIJOL|FRIJOLES|JUDIAS)\b/g,'POROTOS'],[/\b(?:TAHINI|TAHINA|TAHIN)\b/g,'TAHINE'],[/\bQUINUA\b/g,'QUINOA'],
    [/\b(?:POCHOCLOS?|PORORO|PALOMITAS|PISINGALLO)\b/g,'PSINGALLO'],[/\bMAIZENA\b/g,'MAICENA'],
    [/\bGALLETITAS?\b/g,'GALLETAS'],[/\bXANT(?:ANA|HAN)\b/g,'XANTICA'],[/\bYOG(?:H?URT?|HURTH?)\b/g,'YOGURT'],
    [/\bESPIRULINA\b/g,'SPIRULINA'],[/\bNUEZ PELADAS?\b/g,'NUEZ'],[/\bBARRITAS?\b/g,'BARRA'],
    [/\b(?:MANTECA|PASTA|CREMA) DE (MANI|ALMENDRAS?|CAJU|PISTACHOS?)\b/g,'MANTEQUILLA DE $1']
  ];
  function llano(s){OTROS.forEach(function(r){s=s.replace(r[0],r[1]);});return s;}

  /* Singular y plural, masculino y femenino: nueces = nuez, tostada = tostados. */
  function raiz(w){
    if(w.length<4||/\d/.test(w))return w;
    var r=w.replace(/CES$/,'Z');
    if(r===w)r=w.replace(/(?:ES|S|E)$/,'');
    if(r.length>=5)r=r.replace(/[OA]$/,'');
    return r;
  }
  /* Cómo suena: jengivre = jengibre, asucar = azúcar. */
  function sonido(w){
    return w.replace(/CH/g,'1').replace(/LL/g,'Y').replace(/QU(?=[EI])/g,'K').replace(/G(?=[EI])/g,'J').replace(/C(?=[EI])/g,'S')
      .replace(/[CQ]/g,'K').replace(/Z/g,'S').replace(/[VW]/g,'B').replace(/H/g,'').replace(/(.)\1+/g,'$1');
  }
  /* Letras de diferencia entre dos palabras; dos letras cruzadas cuentan como una. */
  function distancia(a,b,max){
    if(Math.abs(a.length-b.length)>max)return max+1;
    var d=[],i,j;
    for(i=0;i<=a.length;i++){d[i]=[i];}
    for(j=0;j<=b.length;j++){d[0][j]=j;}
    for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++){
      var c=a[i-1]===b[j-1]?0:1;
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
    }
    return d[a.length][b.length];
  }

  function palabras(s){return s?s.split(' ').map(function(w){return {w:w,r:raiz(w),s:sonido(w),sr:sonido(raiz(w))};}):[];}

  var guardado=null;   // el índice de la última lista: se rehace sólo si la lista cambia
  function indice(lista,campos){
    if(guardado&&guardado.lista===lista&&guardado.n===lista.length)return guardado.items;
    var items=lista.map(function(p){
      var c=campos(p),nom=llano(norm(c.nombre));
      /* "Granola sin pasas" no es un resultado para "pasas": lo que va después de SIN no cuenta. */
      return {p:p,nom:nom,n:palabras(nom.replace(/\bSIN (?!TACC|GLUTEN)[A-Z]+/g,'').replace(/\s+/g,' ').trim()),m:palabras(norm(c.marca)),e:palabras(norm(c.envase)),
        rub:norm(c.rubro),r:palabras(norm(c.rubro)),sellos:c.sellos||[]};
    });
    guardado={lista:lista,n:lista.length,items:items};
    return items;
  }

  /* Qué tan bien pega una palabra escrita (q) con una del producto (x). */
  function pega(q,x,parcial){
    if(q.w===x.w)return 10;
    if(q.w.length<2)return 0;
    if(q.w.length>3&&x.w.length>3&&q.r===x.r)return 9;
    if((parcial||q.w.length>=4)&&x.w.indexOf(q.w)===0)return 7;
    if(q.w.length>=4&&x.w.length>=4&&q.sr===x.sr)return 7;
    if(q.w.length>=4&&q.s.length>=4&&x.s.indexOf(q.s)===0)return 6;
    if(q.w.length>=5&&x.w.indexOf(q.w)>0)return 4;
    return 0;
  }
  /* Sólo para palabras que no existen en la tienda: errores de tipeo. */
  function pegaParecido(q,x){
    if(q.w.length<5||q.s.length<5||q.s[0]!==x.s[0]||/\d/.test(x.w))return 0;
    var max=q.w.length>=8?2:1;
    if(x.s.length>=4&&distancia(q.s,x.s,max)<=max)return 3;
    if(q.sr.length>=4&&x.sr.length>=4&&distancia(q.sr,x.sr,max)<=max)return 3;
    if(q.s.length>=6&&x.s.length>q.s.length&&distancia(q.s,x.s.slice(0,q.s.length),1)<=1)return 2;
    return 0;
  }
  function mejor(q,ws,f,parcial){var b=0;for(var i=0;i<ws.length;i++){var v=f(q,ws[i],parcial);if(v>b)b=v;}return b;}

  function partir(texto){
    var t=' '+llano(norm(texto))+' ',ts=[];
    SELLOS.forEach(function(s){if(t.search(s[1])>=0){t=t.replace(s[1],' ');ts.push({sello:s[0],re:s[2]});}});
    /* "sin sal", "sin cáscara": se buscan juntas, para no traer justo lo contrario. */
    t=t.replace(/ SIN ([A-Z]{3,})(?= )/g,function(_,w){ts.push({frase:'SIN '+raiz(w)});return ' ';});
    var ws=norm(t).split(' ').filter(function(w){return w&&!VACIAS[w];});
    var sigue=!/\s$/.test(texto);   // la última palabra puede estar a medio escribir
    var out=palabras(ws.join(' '));
    out.forEach(function(q,i){q.ult=sigue&&i===out.length-1;});
    if(out.length&&out.length+ts.length>1){var u=out[out.length-1];if(u.w.length===1&&!/\d/.test(u.w))u.opcional=true;}
    return out.concat(ts);
  }

  window.palBuscar=function(lista,texto,campos){
    lista=lista||[];
    var qs=partir(String(texto||''));
    if(!qs.length||!lista.length)return {prods:[],exacta:true};
    var items=indice(lista,campos);
    var frase=qs.filter(function(q){return q.w;}).map(function(q){return q.w;}).join(' ');
    var raices=qs.map(function(q){return q.r||'';});

    /* Hay rubros que se piden por su nombre y no por el del producto: "vino" son los
       Malbec y los Syrah, que no dicen "vino" en ningún lado. Solo cuando NADIE del rubro
       se llama como lo escrito, y con la primera palabra del rubro: con "aceite", "miel" o
       "vinagre" manda el nombre, para no traer de más. */
    var plural=function(w){return w.replace(/(?:ES|S)$/,'');};
    qs.forEach(function(q){
      if(!q.w||q.w.length<4)return;
      var con={};
      items.forEach(function(it){
        if(!it.r.length||plural(it.r[0].w)!==plural(q.w))return;
        con[it.rub]=(con[it.rub]||0)+(mejor(q,it.n,pega,false)>=7?1:0);
      });
      q.rubros=Object.keys(con).filter(function(r){return !con[r];});
    });
    /* "té de boldo", "infusión de manzanilla": el producto se llama Boldo o Manzanilla,
       a secas. Vale si en el rubro de infusiones hay alguno con el resto de lo escrito. */
    var INF=/^(?:TE|TES|INFUSION|INFUSIONES|TISANA|TISANAS|HIERBA|HIERBAS|YUYO|YUYOS)$/;
    var resto=qs.filter(function(q){return q.w&&!INF.test(q.w);});
    if(resto.length&&resto.length<qs.length&&items.some(function(it){
      return it.rub.indexOf('INFUSION')>=0&&resto.every(function(q){return mejor(q,it.n,pega,q.ult)>=6;});
    }))qs.forEach(function(q){q.infusion=INF.test(q.w||'');});

    function puntos(q,it,f){
      if(q.rubros&&q.rubros.indexOf(it.rub)>=0&&f===pega)return 14;
      if(q.infusion&&it.rub.indexOf('INFUSION')>=0)return Math.max(2,mejor(q,it.n,f,q.ult));
      if(q.sello)return q.re.test(it.nom)?10:(it.sellos.indexOf(q.sello)>=0||q.re.test(it.rub)?6:0);
      if(q.frase)return it.nom.indexOf(q.frase)>=0?10:0;
      return Math.max(mejor(q,it.n,f,q.ult),mejor(q,it.m,f,q.ult)*.9,f===pega?mejor(q,it.e,f,false)*.5:0);
    }
    var tabla=qs.map(function(q){
      var fila=items.map(function(it){return puntos(q,it,pega);});
      q.hay=fila.some(function(v){return v>0;});
      if(!q.hay&&q.w&&!q.opcional){
        fila=items.map(function(it){return mejor(q,it.r,pega,q.ult)*.4;});   // "infusiones", "repostería"
        q.hay=fila.some(function(v){return v>0;});
        if(!q.hay){fila=items.map(function(it){return puntos(q,it,pegaParecido);});q.hay=fila.some(function(v){return v>0;});}
      }
      return fila;
    });
    var oblig=qs.map(function(q,i){return i;}).filter(function(i){return !qs[i].opcional;});

    function total(k){
      var it=items[k],s=0;
      for(var i=0;i<qs.length;i++)s+=tabla[i][k];
      if(frase&&it.nom.indexOf(frase)===0)s+=5;
      else if(frase&&(' '+it.nom).indexOf(' '+frase)>=0)s+=3;
      if(it.n.length&&raices[0]&&it.n[0].r===raices[0])s+=3;
      return s-it.n.length*.15;
    }
    function ordenar(ks){
      return ks.map(function(k){return {k:k,s:total(k)};})
        .sort(function(a,b){return b.s-a.s||(items[a.k].nom<items[b.k].nom?-1:1);})
        .map(function(x){return items[x.k].p;});
    }
    /* Si lo escrito es el nombre de un rubro, entra el rubro completo. */
    function esRubro(it){
      if(!it.r.length||qs.some(function(q){return !q.w;}))return false;
      var rs=it.r.filter(function(x){return !VACIAS[x.w];});
      return rs.length===qs.length&&rs.every(function(x){return raices.indexOf(x.r)>=0;});
    }
    var ks=[];
    items.forEach(function(it,k){if((oblig.length&&oblig.every(function(i){return tabla[i][k]>0;}))||esRubro(it))ks.push(k);});
    if(ks.length)return {prods:ordenar(ks),exacta:true};

    /* Nada tiene todo lo escrito: lo que más se acerca, priorizando la primera palabra. */
    var max=0,cuenta=items.map(function(it,k){
      /* Quien pide sin gluten no puede recibir "parecidos" que no lo sean. */
      if(qs.some(function(q,i){return q.sello&&!(tabla[i][k]>0);}))return 0;
      var c=0;oblig.forEach(function(i,o){if(tabla[i][k]>0)c+=o===0?1.5:1;});
      if(c>max)max=c;return c;
    });
    if(!max)return {prods:[],exacta:true};
    items.forEach(function(it,k){if(cuenta[k]===max)ks.push(k);});
    return {prods:ordenar(ks),exacta:false};
  };
})();
