import type { Rule, TopicContent, TopicInfo } from '../types.ts';
import buyukHarf from '../data/buyuk-harf.json';

/** The LGS dilbilgisi topics on the home screen. Only active ones have content. */
export const TOPICS: TopicInfo[] = [
  { id: 'buyuk-harf', name: 'Büyük harflerin kullanıldığı yerler', blurb: 'Özel adlar, tarihler, eserler ve tuzakları', status: 'active' },
  { id: 'fiilimsiler', name: 'Fiilimsiler', blurb: 'İsim-fiil, sıfat-fiil, zarf-fiil', status: 'soon' },
  { id: 'cumlenin-ogeleri', name: 'Cümlenin ögeleri', blurb: 'Yüklem, özne, nesne, tümleçler', status: 'soon' },
  { id: 'fiilde-cati', name: 'Fiilde çatı', blurb: 'Etken, edilgen, dönüşlü, işteş', status: 'soon' },
  { id: 'cumle-turleri', name: 'Cümle türleri', blurb: 'Yapı, anlam ve yüklem bakımından', status: 'soon' },
  { id: 'yazim-kurallari', name: 'Yazım kuralları', blurb: 'Bitişik ve ayrı yazılanlar, kısaltmalar', status: 'soon' },
  { id: 'noktalama', name: 'Noktalama işaretleri', blurb: 'Virgül, noktalı virgül, iki nokta...', status: 'soon' },
  { id: 'anlatim-bozukluklari', name: 'Anlatım bozuklukları', blurb: 'Anlam ve yapı bozuklukları', status: 'soon' },
];

const CONTENT: Record<string, TopicContent> = {
  'buyuk-harf': buyukHarf as TopicContent,
};

export const topicInfo = (id: string) => TOPICS.find(t => t.id === id);
export const topicContent = (id: string): TopicContent | undefined => CONTENT[id];

export const ruleById = (content: TopicContent, id: string): Rule | undefined => content.rules.find(r => r.id === id);
