// Bibliothèque d'exercices pour composer sa séance : [nom, muscles principaux, muscles secondaires, séries, reps, repos (s)].
const CATALOG = {
  'Pecs': [
    ['Développé couché barre', ['pectoraux'], ['triceps', 'deltoides_anterieurs'], 4, '6-8', 150],
    ['Développé couché haltères', ['pectoraux'], ['triceps', 'deltoides_anterieurs'], 4, '8-10', 120],
    ['Développé incliné barre', ['pectoraux', 'deltoides_anterieurs'], ['triceps'], 4, '6-8', 150],
    ['Développé incliné haltères', ['pectoraux', 'deltoides_anterieurs'], ['triceps'], 3, '8-10', 120],
    ['Développé décliné', ['pectoraux'], ['triceps'], 3, '8-10', 120],
    ['Chest press machine', ['pectoraux'], ['triceps'], 3, '10-12', 90],
    ['Écarté haltères', ['pectoraux'], ['deltoides_anterieurs'], 3, '10-12', 75],
    ['Écarté poulie vis-à-vis', ['pectoraux'], ['deltoides_anterieurs'], 3, '12-15', 60],
    ['Pec deck', ['pectoraux'], [], 3, '12-15', 60],
    ['Dips (pecs)', ['pectoraux', 'triceps'], ['deltoides_anterieurs'], 3, '8-12', 90],
    ['Pompes', ['pectoraux'], ['triceps', 'deltoides_anterieurs', 'abdominaux'], 3, 'max', 60]
  ],
  'Dos': [
    ['Tractions', ['dorsaux'], ['biceps', 'haut_du_dos'], 4, '6-10', 120],
    ['Tractions lestées', ['dorsaux'], ['biceps', 'haut_du_dos'], 4, '5-8', 150],
    ['Tirage vertical', ['dorsaux'], ['biceps', 'haut_du_dos'], 4, '8-12', 90],
    ['Tirage vertical prise neutre', ['dorsaux'], ['biceps'], 3, '10-12', 90],
    ['Rowing barre', ['dorsaux', 'haut_du_dos'], ['biceps', 'lombaires'], 4, '6-8', 120],
    ['Rowing haltère un bras', ['dorsaux', 'haut_du_dos'], ['biceps'], 3, '8-12', 90],
    ['T-bar row', ['dorsaux', 'haut_du_dos'], ['biceps', 'lombaires'], 4, '8-10', 120],
    ['Rowing câble assis', ['haut_du_dos', 'dorsaux'], ['biceps'], 3, '10-12', 90],
    ['Rowing poitrine appuyée', ['haut_du_dos'], ['dorsaux', 'deltoides_posterieurs'], 3, '10-12', 90],
    ['Pull-over poulie', ['dorsaux'], ['pectoraux'], 3, '12-15', 60],
    ['Soulevé de terre', ['lombaires', 'fessiers', 'ischios'], ['dorsaux', 'trapezes', 'avant_bras'], 4, '3-5', 180],
    ['Extension lombaire', ['lombaires'], ['fessiers', 'ischios'], 3, '12-15', 60]
  ],
  'Épaules & trapèzes': [
    ['Développé militaire barre', ['deltoides_anterieurs'], ['triceps', 'deltoides_lateraux'], 4, '5-8', 150],
    ['Développé haltères assis', ['deltoides_anterieurs'], ['triceps', 'deltoides_lateraux'], 3, '8-10', 120],
    ['Développé Arnold', ['deltoides_anterieurs', 'deltoides_lateraux'], ['triceps'], 3, '8-12', 90],
    ['Élévations latérales', ['deltoides_lateraux'], [], 4, '12-15', 60],
    ['Élévations latérales poulie', ['deltoides_lateraux'], [], 3, '12-15', 60],
    ['Oiseau haltères', ['deltoides_posterieurs'], ['haut_du_dos'], 3, '12-15', 60],
    ['Face pull', ['deltoides_posterieurs', 'haut_du_dos'], ['trapezes'], 3, '12-15', 60],
    ['Shrugs haltères', ['trapezes'], ['avant_bras'], 3, '10-12', 75],
    ['Shrugs barre', ['trapezes'], ['avant_bras'], 3, '8-12', 75]
  ],
  'Bras': [
    ['Curl barre', ['biceps'], ['avant_bras'], 3, '8-10', 75],
    ['Curl haltères alterné', ['biceps'], ['avant_bras'], 3, '10-12', 60],
    ['Curl incliné haltères', ['biceps'], [], 3, '10-12', 60],
    ['Curl marteau', ['biceps', 'avant_bras'], [], 3, '10-12', 60],
    ['Curl pupitre', ['biceps'], [], 3, '10-12', 60],
    ['Curl poulie', ['biceps'], [], 3, '12-15', 60],
    ['Barre au front', ['triceps'], [], 3, '8-10', 75],
    ['Extension triceps poulie corde', ['triceps'], [], 3, '12-15', 60],
    ['Extension nuque haltère', ['triceps'], [], 3, '10-12', 60],
    ['Dips (triceps)', ['triceps'], ['pectoraux', 'deltoides_anterieurs'], 3, '8-12', 90],
    ['Développé couché prise serrée', ['triceps', 'pectoraux'], ['deltoides_anterieurs'], 3, '6-8', 120],
    ['Curl poignets', ['avant_bras'], [], 3, '15-20', 45]
  ],
  'Jambes': [
    ['Squat barre', ['quadriceps', 'fessiers'], ['ischios', 'lombaires', 'adducteurs'], 4, '5-8', 180],
    ['Front squat', ['quadriceps'], ['fessiers', 'abdominaux'], 4, '5-6', 150],
    ['Goblet squat', ['quadriceps', 'fessiers'], ['adducteurs'], 3, '10-12', 90],
    ['Presse à cuisses', ['quadriceps', 'fessiers'], ['ischios'], 4, '10-12', 120],
    ['Hack squat', ['quadriceps'], ['fessiers'], 3, '8-12', 120],
    ['Fentes bulgares', ['quadriceps', 'fessiers'], ['ischios', 'adducteurs'], 3, '8-10', 90],
    ['Fentes marchées', ['quadriceps', 'fessiers'], ['ischios'], 3, '10-12', 90],
    ['Leg extension', ['quadriceps'], [], 3, '12-15', 60],
    ['Soulevé de terre roumain', ['ischios', 'fessiers'], ['lombaires'], 4, '8-10', 120],
    ['Leg curl', ['ischios'], ['mollets'], 3, '10-12', 60],
    ['Hip thrust', ['fessiers'], ['ischios'], 4, '8-12', 90],
    ['Machine adducteurs', ['adducteurs'], [], 3, '12-15', 60],
    ['Mollets debout', ['mollets'], [], 4, '10-15', 60],
    ['Mollets assis', ['mollets'], [], 3, '12-15', 60]
  ],
  'Abdos & gainage': [
    ['Relevés de jambes suspendu', ['abdominaux'], ['obliques'], 3, '10-15', 60],
    ['Crunch poulie', ['abdominaux'], [], 3, '12-15', 60],
    ['Planche', ['abdominaux'], ['obliques', 'lombaires'], 3, '45 s', 45],
    ['Planche latérale', ['obliques'], ['abdominaux'], 3, '30 s/côté', 45],
    ['Ab wheel', ['abdominaux'], ['dorsaux'], 3, '8-12', 60],
    ['Pallof press', ['obliques'], ['abdominaux'], 3, '10/côté', 45],
    ['Russian twist', ['obliques'], ['abdominaux'], 3, '20', 45]
  ],
  'CrossFit & haltéro': [
    ['Power clean', ['fessiers', 'ischios', 'trapezes'], ['quadriceps', 'lombaires'], 5, '3', 120],
    ['Thrusters', ['quadriceps', 'deltoides_anterieurs'], ['fessiers', 'triceps'], 4, '8-10', 90],
    ['Push press', ['deltoides_anterieurs'], ['triceps', 'quadriceps'], 4, '5', 120],
    ['Kettlebell swing', ['fessiers', 'ischios'], ['lombaires', 'deltoides_anterieurs'], 4, '15-20', 60],
    ['Wall balls', ['quadriceps', 'fessiers', 'deltoides_anterieurs'], ['triceps'], 4, '15-20', 60],
    ['Box jumps', ['quadriceps', 'fessiers'], ['mollets'], 4, '10', 60],
    ['Burpees', ['pectoraux', 'quadriceps'], ['abdominaux', 'triceps'], 4, '10-15', 60],
    ['Toes to bar', ['abdominaux'], ['dorsaux', 'avant_bras'], 4, '10', 60],
    ['Double unders', ['mollets'], ['deltoides_anterieurs'], 4, '50', 45]
  ],
  'Cardio & HYROX': [
    ['Rameur', ['dorsaux', 'quadriceps'], ['biceps', 'fessiers'], 1, '1000 m', 120],
    ['SkiErg', ['dorsaux', 'triceps'], ['abdominaux'], 1, '1000 m', 120],
    ['Course (tapis ou piste)', ['quadriceps', 'mollets'], ['ischios', 'fessiers'], 1, '1 km', 90],
    ['Assault bike', ['quadriceps'], ['fessiers', 'deltoides_anterieurs'], 1, '10 min', 60],
    ['Sled push', ['quadriceps', 'fessiers'], ['mollets', 'triceps'], 4, '12,5 m', 90],
    ['Sled pull', ['dorsaux', 'ischios'], ['biceps', 'avant_bras'], 4, '12,5 m', 90],
    ['Farmers carry', ['avant_bras', 'trapezes'], ['abdominaux', 'fessiers'], 4, '50 m', 75],
    ['Sandbag lunges', ['quadriceps', 'fessiers'], ['abdominaux'], 4, '25 m', 90],
    ['Burpee broad jumps', ['quadriceps', 'fessiers', 'pectoraux'], ['abdominaux'], 4, '20 m', 75]
  ]
};
const CATALOG_FLAT = Object.entries(CATALOG).flatMap(([g, l]) => l.map(([nom, m, s, series, reps, repos]) => ({ g, nom, m, s, series, reps, repos })));
