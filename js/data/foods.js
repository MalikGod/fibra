/* Fibra — catálogo de alimentos. Valores por 100 g da parte comestível (referência: TACO/USDA; pratos e industrializados são médias).
   Linha: id|nome|kcal|proteína|carbo|gordura|fibra|porção caseira|gramas da porção */
(function () {
  'use strict';
  const T = {
    'Carnes': `
frango-peito|Peito de frango grelhado|159|32|0|2.5|0|1 filé|120
frango-peito-cozido|Peito de frango cozido|163|31.5|0|3.2|0|1 filé|120
frango-desfiado|Frango desfiado|163|31|0|3.4|0|1 colher de sopa|25
frango-sobrecoxa|Sobrecoxa de frango sem pele|200|27|0|9.8|0|1 unidade|90
frango-coxa|Coxa de frango sem pele|167|26.9|0|5.8|0|1 unidade|50
frango-assado|Frango assado com pele|215|26|0|12|0|1 pedaço|120
frango-moido|Frango moído refogado|170|26|0|7|0|1 colher de sopa|25
patinho|Patinho grelhado|219|35.9|0|7.3|0|1 bife|100
patinho-moido|Patinho moído refogado|190|29|0|7.8|0|1 colher de sopa|25
acem-moido|Acém moído refogado|212|26.7|0|10.9|0|1 colher de sopa|25
alcatra|Alcatra grelhada|241|31.9|0|11.6|0|1 bife|100
coxao-mole|Coxão mole grelhado|219|32.4|0|8.9|0|1 bife|100
contrafile|Contrafilé grelhado|278|32.4|0|15.5|0|1 bife|100
file-mignon|Filé mignon grelhado|220|32.8|0|8.8|0|1 medalhão|80
maminha|Maminha grelhada|193|30.7|0|6.9|0|1 fatia|60
picanha|Picanha grelhada|289|26.4|0|19.5|0|1 fatia|60
fraldinha|Fraldinha assada|260|27|0|16.5|0|1 fatia|60
costela|Costela bovina assada|373|28.8|0|27.7|0|1 pedaço|80
figado|Fígado grelhado|225|29.9|4.2|9|0|1 bife|100
carne-seca|Carne-seca cozida|313|26.9|0|21.9|0|1 colher de sopa|25
lombo|Lombo suíno assado|210|35.7|0|6.4|0|1 fatia|60
bisteca|Bisteca suína grelhada|280|28.9|0|17.4|0|1 unidade|100
pernil|Pernil suíno assado|262|32.1|0|13.9|0|1 fatia|60
linguica-porco|Linguiça suína grelhada|296|23.2|0|21.9|0|1 gomo|60
linguica-frango|Linguiça de frango grelhada|244|18.2|0|18.4|0|1 gomo|60
bacon|Bacon frito|541|37|1.4|42|0|1 fatia|10
hamburguer-bovino|Hambúrguer bovino grelhado|210|22|2|12.5|0|1 unidade|80
salsicha|Salsicha|257|11|3|22.2|0|1 unidade|50
presunto|Presunto|110|16|2|4|0|1 fatia|15
peito-peru|Peito de peru|105|18|3|2|0|1 fatia|15
mortadela|Mortadela|269|12|5.8|21.6|0|1 fatia|15`,
    'Peixes': `
tilapia|Tilápia grelhada|128|26.2|0|2.7|0|1 filé|120
salmao|Salmão grelhado|229|25|0|14|0|1 filé|120
merluza|Merluza assada|122|26.6|0|0.9|0|1 filé|120
atum-agua|Atum em água|116|26|0|0.9|0|1 lata|120
atum-oleo|Atum em óleo escorrido|180|26|0|8|0|1 lata|120
sardinha-lata|Sardinha em óleo escorrida|208|24.6|0|11.5|0|1 unidade|40
sardinha|Sardinha assada|164|32.2|0|3|0|1 unidade|50
camarao|Camarão cozido|99|21|0.2|1.2|0|1 unidade|12`,
    'Ovos e laticínios': `
ovo|Ovo cozido|146|13.3|0.6|9.5|0|1 unidade|50
ovo-mexido|Ovo mexido|155|12|1.2|11.3|0|1 unidade|50
ovo-frito|Ovo frito|205|14|0.9|15.8|0|1 unidade|50
clara|Clara de ovo cozida|54|12|0.7|0.1|0|1 unidade|33
omelete|Omelete|168|12.5|1.2|12.5|0|1 unidade|110
ovo-codorna|Ovo de codorna cozido|164|13.4|0.9|11.5|0|1 unidade|10
leite-integral|Leite integral|60|3.1|4.7|3.2|0|1 copo|200
leite-semi|Leite semidesnatado|46|3.1|4.8|1.6|0|1 copo|200
leite-desnatado|Leite desnatado|35|3.3|4.9|0.2|0|1 copo|200
leite-zero-lactose|Leite zero lactose|46|3.1|4.8|1.6|0|1 copo|200
leite-po|Leite em pó integral|497|25.4|39.2|26.9|0|1 colher de sopa|15
iogurte-natural|Iogurte natural integral|61|3.5|4.7|3.3|0|1 pote|170
iogurte-desn|Iogurte natural desnatado|42|3.8|5.8|0.3|0|1 pote|170
iogurte-grego|Iogurte grego tradicional|120|5|13|5.3|0|1 pote|100
iogurte-grego-zero|Iogurte grego zero|56|9|4.5|0.2|0|1 pote|100
iogurte-proteico|Iogurte proteico|63|10|5|0.3|0|1 garrafa|250
iogurte-morango|Iogurte de morango|70|2.7|9.7|2.3|0|1 garrafa|170
kefir|Kefir|60|3.4|4.5|3.2|0|1 copo|200
queijo-minas|Queijo minas frescal|264|17.4|3.2|20.2|0|1 fatia|30
queijo-minas-light|Queijo minas frescal light|170|19|3|9|0|1 fatia|30
queijo-mussarela|Queijo muçarela|330|22.6|3|25.2|0|1 fatia|20
queijo-prato|Queijo prato|360|22.7|1.9|29.1|0|1 fatia|20
queijo-coalho|Queijo coalho|330|23|2|25.5|0|1 espeto|50
queijo-parmesao|Queijo parmesão|420|35.6|1.7|30|0|1 colher de sopa|10
cottage|Queijo cottage|98|11.1|3.4|4.3|0|1 colher de sopa|30
ricota|Ricota|140|12.6|3.8|8.1|0|1 fatia|30
requeijao|Requeijão cremoso|257|9.6|2.4|23.4|0|1 colher de sopa|25
requeijao-light|Requeijão light|175|11|3.5|13|0|1 colher de sopa|25
cream-cheese|Cream cheese|290|6|4.5|27.5|0|1 colher de sopa|25
cream-cheese-light|Cream cheese light|185|8|6|14.3|0|1 colher de sopa|25
creme-leite|Creme de leite|221|1.5|4.5|22.5|0|1 colher de sopa|15`,
    'Grãos e massas': `
arroz-branco|Arroz branco cozido|128|2.5|28.1|0.2|1.6|1 colher de sopa|25
arroz-integral|Arroz integral cozido|124|2.6|25.8|1|2.7|1 colher de sopa|25
arroz-parbo|Arroz parboilizado cozido|123|2.6|27.5|0.3|1.3|1 colher de sopa|25
macarrao|Macarrão cozido|157|5.8|30.9|0.9|1.8|1 pegador|100
macarrao-integral|Macarrão integral cozido|140|5.7|28|1.2|4|1 pegador|100
quinoa|Quinoa cozida|120|4.4|21.3|1.9|2.8|1 colher de sopa|25
cuscuz|Cuscuz de milho cozido|113|2.2|25.3|0.7|2.1|1 fatia|100
tapioca|Tapioca (goma hidratada)|240|0|60|0|0|1 colher de sopa|20
aveia|Aveia em flocos|394|13.9|66.6|8.5|9.1|1 colher de sopa|15
farelo-aveia|Farelo de aveia|360|17|62|7|15|1 colher de sopa|15
granola|Granola|430|10|68|13|7|1 colher de sopa|15
granola-zero|Granola sem açúcar|420|12|58|16|10|1 colher de sopa|15
cereal-milho|Cereal matinal de milho|365|7.2|83.8|1|4.1|1 xícara|30
farinha-mandioca|Farinha de mandioca|365|1.2|89|0.3|6.4|1 colher de sopa|15
farofa|Farofa pronta|406|2.1|80.3|9.1|7.8|1 colher de sopa|15
fuba|Fubá|353|7.2|78.9|1.9|4.7|1 colher de sopa|12
pipoca|Pipoca com óleo|448|9.9|70.3|15.9|14.3|1 xícara|10
milho|Milho verde cozido|98|3.2|21|1.3|2.8|1 espiga|100
milho-lata|Milho em conserva|98|3.2|17.1|2.4|4.6|1 colher de sopa|20`,
    'Pães': `
pao-frances|Pão francês|300|8|58.6|3.1|2.3|1 unidade|50
pao-forma|Pão de forma|265|8.5|50|3.2|2.5|1 fatia|25
pao-integral|Pão de forma integral|253|9.4|49.9|3.7|6.9|1 fatia|25
pao-proteico|Pão proteico|250|18|32|5.5|8|1 fatia|30
pao-sirio|Pão sírio|275|9|56|1.2|2.2|1 unidade|60
pao-hamburguer|Pão de hambúrguer|280|8.5|51|4.5|2.2|1 unidade|60
pao-hotdog|Pão de hot dog|280|8|52|4.4|2.2|1 unidade|50
pao-queijo|Pão de queijo|363|5.1|34.2|24.6|0.6|1 unidade|40
pao-doce|Pão doce|310|8|56|6|1.9|1 unidade|60
fermentacao-natural|Pão de fermentação natural|250|8.5|50|1.3|2.5|1 fatia|50
torrada|Torrada|377|10.5|74.6|3.3|3.4|1 unidade|8
rap10|Wrap de trigo|300|8|50|7.5|3|1 unidade|35
biscoito-agua|Biscoito água e sal|432|10.1|68.7|14.4|2.5|1 unidade|6
biscoito-arroz|Biscoito de arroz|385|8|82|2.8|4|1 unidade|9`,
    'Tubérculos': `
batata-doce|Batata-doce cozida|77|0.6|18.4|0.1|2.2|1 fatia|40
batata-inglesa|Batata inglesa cozida|52|1.2|11.9|0|1.3|1 unidade|130
batata-assada|Batata assada|93|2.5|21|0.1|2.2|1 unidade|150
pure|Purê de batata|95|2|14.5|3.4|1.4|1 colher de sopa|40
batata-frita|Batata frita|267|5|35.6|13.1|8.1|1 pegador|50
mandioca|Mandioca cozida|125|0.6|30.1|0.3|1.6|1 pedaço|60
mandioca-frita|Mandioca frita|300|1.4|50.3|11.2|1.9|1 pedaço|40
mandioquinha|Mandioquinha cozida|80|0.9|18.9|0.2|1.8|1 pedaço|50
inhame|Inhame cozido|97|2|23.2|0.2|3|1 pedaço|60`,
    'Leguminosas': `
feijao-carioca|Feijão carioca cozido|76|4.8|13.6|0.5|8.5|1 concha|100
feijao-preto|Feijão preto cozido|77|4.5|14|0.5|8.4|1 concha|100
feijao-fradinho|Feijão-fradinho cozido|78|5.1|13.5|0.6|7.5|1 concha|100
feijao-branco|Feijão-branco cozido|120|8|22|0.5|6.3|1 concha|100
feijao-tropeiro|Feijão tropeiro|170|10.2|19.6|6.8|3.6|1 colher de sopa|30
lentilha|Lentilha cozida|93|6.3|16.3|0.5|7.9|1 concha|100
grao-bico|Grão-de-bico cozido|155|8.5|26|2.5|7.6|1 colher de sopa|25
ervilha|Ervilha cozida|80|5.4|14|0.3|5.1|1 colher de sopa|25
soja|Soja cozida|151|14|11|6.8|5.6|1 colher de sopa|25
pts|Proteína de soja hidratada|112|17|11|0.4|5.5|1 colher de sopa|25
tofu|Tofu|76|7.5|2.1|4.5|0.8|1 fatia|50
homus|Homus|177|7.9|14.3|9.6|6|1 colher de sopa|25`,
    'Legumes e verduras': `
alface|Alface|14|1.3|2.4|0.2|1.8|1 folha|10
rucula|Rúcula|16|1.8|2.2|0.1|1.7|1 xícara|20
espinafre|Espinafre refogado|42|2.7|4.2|2.2|2.5|1 colher de sopa|25
couve|Couve refogada|90|1.7|8.7|6.6|5.7|1 colher de sopa|20
repolho|Repolho cru|17|0.9|3.9|0.1|1.9|1 colher de sopa|10
brocolis|Brócolis cozido|25|2.1|4.4|0.5|3.4|1 ramo|30
couve-flor|Couve-flor cozida|19|1.2|3.9|0.3|2.1|1 ramo|30
tomate|Tomate|15|1.1|3.1|0.2|1.2|1 unidade|100
tomate-cereja|Tomate-cereja|18|0.9|3.9|0.2|1.2|1 unidade|10
pepino|Pepino|10|0.9|2|0|1.1|1 unidade|150
cenoura|Cenoura crua|34|1.3|7.7|0.2|3.2|1 unidade|80
cenoura-cozida|Cenoura cozida|30|0.8|6.7|0.2|2.6|1 colher de sopa|25
beterraba|Beterraba cozida|32|1.3|7.2|0.1|1.9|1 fatia|15
abobrinha|Abobrinha cozida|15|1.1|3|0.2|1.6|1 colher de sopa|30
berinjela|Berinjela cozida|19|0.7|4.5|0.1|2.5|1 colher de sopa|25
abobora|Abóbora cabotiá cozida|48|1.4|10.8|0.7|2.5|1 pedaço|50
chuchu|Chuchu cozido|19|0.4|4.8|0|1|1 colher de sopa|25
quiabo|Quiabo refogado|40|2|6.5|1.3|4|1 colher de sopa|25
vagem|Vagem cozida|28|1.8|5.5|0.2|2.9|1 colher de sopa|20
pimentao|Pimentão|23|1.1|5|0.2|2.2|1 unidade|100
cebola|Cebola|39|1.7|8.9|0.1|2.2|1 unidade|80
cogumelo|Cogumelo refogado|42|3|4.5|1.8|2|1 colher de sopa|25
palmito|Palmito em conserva|23|2.2|4.5|0.4|2.9|1 unidade|40
salada-mista|Salada de folhas e tomate|16|1.2|2.8|0.2|1.6|1 prato|80
legumes-mix|Legumes no vapor|32|1.7|6.5|0.3|2.8|1 colher de sopa|30`,
    'Frutas': `
banana-prata|Banana-prata|98|1.3|26|0.1|2|1 unidade|70
banana-nanica|Banana-nanica|92|1.4|23.8|0.1|1.9|1 unidade|90
banana-terra|Banana-da-terra cozida|124|1.3|32|0.2|2|1 unidade|120
maca|Maçã|56|0.3|15.2|0|1.3|1 unidade|130
mamao|Mamão papaia|40|0.5|10.4|0.1|1|1 fatia|150
mamao-formosa|Mamão formosa|45|0.8|11.6|0.1|1.8|1 fatia|170
laranja|Laranja|45|1|11|0.1|1.8|1 unidade|140
tangerina|Tangerina|38|0.8|9.6|0.1|0.9|1 unidade|130
abacaxi|Abacaxi|48|0.9|12.3|0.1|1|1 fatia|80
manga|Manga|64|0.4|16.7|0.3|1.6|1 unidade|200
melancia|Melancia|33|0.9|8.1|0|0.1|1 fatia|200
melao|Melão|29|0.7|7.5|0|0.3|1 fatia|150
morango|Morango|30|0.9|6.8|0.3|1.7|1 unidade|15
uva|Uva|53|0.7|13.6|0.2|0.9|1 unidade|6
pera|Pera|53|0.6|14|0.1|3|1 unidade|130
kiwi|Kiwi|51|1.3|11.5|0.6|2.7|1 unidade|75
goiaba|Goiaba|54|1.1|13|0.4|6.2|1 unidade|150
abacate|Abacate|96|1.2|6|8.4|6|1 colher de sopa|40
maracuja|Maracujá (polpa)|68|2|12.3|2.1|1.1|1 unidade|50
limao|Limão|32|1.1|9.3|0.3|2.8|1 unidade|60
coco|Coco fresco|406|3.7|10.4|42|5.4|1 pedaço|20
mirtilo|Mirtilo|57|0.7|14.5|0.3|2.4|1 xícara|140
acai-polpa|Açaí polpa sem açúcar|58|0.8|6.2|3.9|2.6|1 polpa|100
acai-xarope|Açaí com xarope|110|0.7|21.5|3.7|1.7|1 tigela|300
uva-passa|Uva-passa|299|3.1|79|0.5|3.7|1 colher de sopa|15
tamara|Tâmara seca|282|2.5|75|0.4|8|1 unidade|8`,
    'Oleaginosas e gorduras': `
azeite|Azeite de oliva|884|0|0|100|0|1 colher de sopa|13
oleo-soja|Óleo de soja|884|0|0|100|0|1 colher de sopa|13
oleo-coco|Óleo de coco|884|0|0|100|0|1 colher de sopa|13
manteiga|Manteiga|726|0.4|0.1|82.4|0|1 colher de chá|5
maionese|Maionese|302|0.6|7.9|30.5|0|1 colher de sopa|15
castanha-para|Castanha-do-pará|643|14.5|15.1|63.5|7.9|1 unidade|4
castanha-caju|Castanha de caju|570|18.5|29.1|46.3|3.7|1 unidade|2.5
amendoim|Amendoim torrado|606|22.5|18.7|54|7.8|1 colher de sopa|15
pasta-amendoim|Pasta de amendoim|600|25|20|48|7|1 colher de sopa|15
amendoas|Amêndoas|581|18.6|29.5|47.3|11.6|1 unidade|1.2
nozes|Nozes|620|14|18.4|59.4|7.2|1 unidade|5
chia|Semente de chia|486|16.5|42.1|30.7|34.4|1 colher de sopa|12
linhaca|Linhaça|495|14.1|43.3|32.3|33.5|1 colher de sopa|10
azeitona|Azeitona verde|137|0.9|4.1|14.2|3.8|1 unidade|4`,
    'Bebidas': `
cafe|Café sem açúcar|5|0.3|0.8|0.1|0|1 xícara|50
cafe-leite|Café com leite|38|2|3.3|1.8|0|1 xícara|200
cha|Chá sem açúcar|1|0|0.3|0|0|1 xícara|200
suco-laranja|Suco de laranja natural|40|0.7|9.2|0.1|0.2|1 copo|200
suco-uva|Suco de uva integral|62|0.3|15|0|0.2|1 copo|200
agua-coco|Água de coco|22|0|5.3|0|0.1|1 copo|200
refrigerante|Refrigerante|41|0|10.3|0|0|1 lata|350
refrigerante-zero|Refrigerante zero|0|0|0|0|0|1 lata|350
cerveja|Cerveja|41|0.6|3.3|0|0|1 lata|350
cerveja-zero|Cerveja sem álcool|25|0.4|5.5|0|0|1 lata|350
vinho|Vinho tinto|83|0.1|2.6|0|0|1 taça|150
caipirinha|Caipirinha|135|0.1|13|0|0.1|1 copo|250
destilado|Cachaça ou vodca|231|0|0|0|0|1 dose|50
leite-soja|Bebida de soja|39|2.6|4.3|1.3|0.4|1 copo|200
leite-amendoas|Bebida de amêndoas|15|0.5|0.3|1.2|0.2|1 copo|200
achocolatado-pronto|Achocolatado pronto|83|2.1|14.2|2.2|0.6|1 caixa|200
vitamina-banana|Vitamina de banana|76|2.6|12.5|2|0.6|1 copo|300
isotonico|Isotônico|25|0|6.2|0|0|1 garrafa|500`,
    'Suplementos': `
whey|Whey concentrado|400|78|8|6.5|0|1 scoop|30
whey-isolado|Whey isolado|371|88|3|0.8|0|1 scoop|30
caseina|Caseína|365|80|7|2|0|1 scoop|30
albumina|Albumina|365|82|8|0.3|0|1 scoop|30
hipercalorico|Hipercalórico|385|17|75|2|2|1 scoop|50
creatina|Creatina|0|0|0|0|0|1 colher de chá|3
barra-proteina|Barra de proteína|360|32|36|12.5|8|1 unidade|45
bebida-proteica|Bebida láctea proteica|62|9.2|5|0.6|0|1 garrafa|250`,
    'Lanches e doces': `
acucar|Açúcar|387|0|99.5|0|0|1 colher de chá|5
mel|Mel|320|0|82|0|0.2|1 colher de sopa|20
geleia|Geleia de fruta|255|0.3|65|0.1|1|1 colher de sopa|20
doce-leite|Doce de leite|306|5.5|59.5|6|0|1 colher de sopa|20
leite-condensado|Leite condensado|313|7.7|57|6.7|0|1 colher de sopa|20
chocolate-leite|Chocolate ao leite|540|7.2|59.6|30.3|2.2|1 quadrado|5
chocolate-70|Chocolate 70%|570|8.5|42|42|11|1 quadrado|10
achocolatado|Achocolatado em pó|401|4.2|91.2|2.2|3.9|1 colher de sopa|10
cacau-po|Cacau em pó|330|20|50|13|30|1 colher de sopa|8
brigadeiro|Brigadeiro|380|5|58|14|1.5|1 unidade|20
pacoca|Paçoca|487|16|52.4|26.1|7.3|1 unidade|20
sorvete|Sorvete de creme|207|3.5|23.6|11|0.7|1 bola|60
gelatina|Gelatina|61|1.4|14.2|0|0|1 pote|110
gelatina-zero|Gelatina zero|8|1.7|0.3|0|0|1 pote|110
bolo-simples|Bolo simples|320|6|50|11|1|1 fatia|60
bolo-chocolate|Bolo de chocolate|410|6.2|54.7|18.5|1.4|1 fatia|60
biscoito-recheado|Biscoito recheado|472|6.4|70.5|19.6|3|1 unidade|13
barra-cereal|Barra de cereal|390|5|73|9|5|1 unidade|22
salgadinho|Salgadinho de milho|500|6.5|60|26|3|1 pacote|45
ketchup|Ketchup|105|1.3|25|0.2|0.5|1 colher de sopa|15
mostarda|Mostarda|70|4|6|3.8|3|1 colher de chá|5
molho-tomate|Molho de tomate|38|1.4|7.7|0.9|3.1|1 concha|80
molho-shoyu|Molho shoyu|61|3.3|11.6|0.3|0|1 colher de sopa|15`,
    'Pratos prontos': `
feijoada|Feijoada|117|8.7|11.6|6.5|5.1|1 concha|150
strogonoff-frango|Strogonoff de frango|157|17.6|2.6|8|0.3|1 concha|120
strogonoff-carne|Strogonoff de carne|173|15|3|10.8|0.3|1 concha|120
carne-panela|Carne de panela|190|24|2|9|0.5|1 pedaço|80
frango-milanesa|Frango à milanesa|221|28.5|7.5|7.8|1.1|1 filé|120
bife-milanesa|Bife à milanesa|352|20.6|12.2|24|0.4|1 bife|120
parmegiana|Frango à parmegiana|210|18|10|11|1|1 filé|200
lasanha|Lasanha à bolonhesa|160|9|15|7|1.2|1 pedaço|250
macarrao-bolonhesa|Macarrão à bolonhesa|132|7|19|3|1.5|1 pegador|120
escondidinho|Escondidinho de carne|140|8|15|5.3|1|1 pedaço|200
baiao|Baião de dois|136|6.2|20.4|3.2|5.1|1 colher de sopa|30
moqueca|Moqueca de peixe|124|13|3|6.6|0.6|1 concha|150
maionese-batata|Salada de maionese|97|1|12|5|1.4|1 colher de sopa|35
canja|Canja|45|4|5|1|0.3|1 concha|130
sopa-legumes|Sopa de legumes|40|1.5|7|0.8|1.5|1 concha|130
coxinha|Coxinha|283|9.6|34.5|11.8|5|1 unidade|80
pastel-carne|Pastel de carne|388|10.1|43.8|20.1|1|1 unidade|80
pastel-queijo|Pastel de queijo|422|8.7|48.1|22.7|1.1|1 unidade|80
esfiha|Esfiha de carne|250|10.5|32|9|1.8|1 unidade|70
pizza-mussarela|Pizza de muçarela|265|11.5|31|10.5|2|1 fatia|110
pizza-calabresa|Pizza de calabresa|275|11.5|29|12.5|2|1 fatia|110
hamburguer|Hambúrguer com queijo|255|13|26|11|1.5|1 unidade|180
cachorro-quente|Cachorro-quente|245|8.5|27|11.5|1.7|1 unidade|150
misto-quente|Misto-quente|285|14|30|12|1.5|1 unidade|100
sanduiche-natural|Sanduíche natural de frango|195|13|22|6|2.5|1 unidade|150
sushi|Sushi|145|5.5|27|1.5|0.7|1 unidade|25
sashimi|Sashimi de salmão|180|20|0|11|0|1 fatia|15
yakisoba|Yakisoba|113|7.5|18.3|2.6|1.1|1 concha|130
crepioca|Crepioca|190|8.5|22|7.3|0|1 unidade|90
panqueca-banana|Panqueca de banana e aveia|170|8.5|22|5.5|2.2|1 unidade|80`,
  };
  FP.data.foods = [];
  FP.data.foodById = {};
  Object.keys(T).forEach((cat) => T[cat].trim().split('\n').forEach((line) => {
    const [id, name, kcal, p, c, f, fiber, pn, pg] = line.split('|');
    const food = { id, name, cat, kcal: +kcal, p: +p, c: +c, f: +f, fiber: +fiber, portion: { name: pn, g: +pg } };
    FP.data.foods.push(food);
    FP.data.foodById[id] = food;
  }));
})();
