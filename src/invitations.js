const dates={
 blossom:['Catch a petal for me?','Meet me under the blossoms!'],
 beach:['Race me to the sunset?','Last one buys ice cream!'],
 lanterns:['Make a wish with me?','I wished for one more lap.'],
 heart:['Two hearts, one more lap?','Meet me by the lake?'],
 coast:['Chase the waves with me!','Sea breeze and a kiss?'],
 pass:['Race me to the stars?','Pick a star for us!'],
 moon:['Moonlight ride for two?','Save me a moonlit kiss!'],
 aurora:['Dance under the lights?','Let’s chase the northern lights!'],
 peach:['Catch me in the clouds!','Pink skies and a rematch?'],
 paris:['A kiss in Paris?','Winner picks the café!'],
 venice:['Meet me by the canal?','A gondola after our lap?'],
 alps:['Last one makes cocoa!','Snowflakes and a hug?'],
 india:['Light a lamp with me?','Let’s race the lights!'],
 poland:['Let’s slide into a hug!','A little ice dancing?'],
 dream:['Fly away with me?','Race me to the rainbow!']
}
const holidays=['Split a gingerbread heart?','Skate with me?','Help me sneak a present?','Meet me by the lights?','A kiss at the castle?']
export function invitation(id,visit,stage=-1){
  return holidays[stage]??dates[id][visit%2]
}
