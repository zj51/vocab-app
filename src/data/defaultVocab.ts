import type { Word } from "../types";

const w = (en: string, cn: string, unit: string, lesson: string, group: string): Word => ({ en, cn, unit, lesson, group });

export const DEFAULT_VOCAB: Word[] = [
  w("journey", "n. (尤指长途)旅行；历程", "Unit 4", "Lesson 2", "journey 相关"),
  w("tour", "n. 旅行，观光 v. 在……旅游；在……巡回演出", "Unit 4", "Lesson 2", "journey 相关"),
  w("trip", "n. 旅游，旅行", "Unit 4", "Lesson 2", "journey 相关"),
  w("voyage", "n. 航行，航海；旅行", "Unit 4", "Lesson 2", "journey 相关"),
  w("excursion", "n. 远足，短途旅行", "Unit 4", "Lesson 2", "journey 相关"),
  w("achieve", "v. 实现，达到；取得", "Unit 1", "Lesson 1", "成功 相关"),
  w("accomplish", "v. 完成，实现", "Unit 1", "Lesson 1", "成功 相关"),
  w("succeed", "v. 成功；继承", "Unit 1", "Lesson 1", "成功 相关"),
  w("effort", "n. 努力，尽力", "Unit 1", "Lesson 1", "成功 相关"),
  w("progress", "n. 进步，进展 v. 前进，进步", "Unit 1", "Lesson 1", "成功 相关"),
  w("affect", "v. 影响；感动", "Unit 1", "Lesson 1", "影响 相关"),
  w("influence", "n./v. 影响", "Unit 1", "Lesson 1", "影响 相关"),
  w("effect", "n. 效果，结果；影响", "Unit 1", "Lesson 1", "影响 相关"),
  w("impact", "n. 冲击，影响 v. 对……产生影响", "Unit 1", "Lesson 1", "影响 相关"),
  w("increase", "v./n. 增加，增长", "Unit 2", "Lesson 1", "增加与减少"),
  w("decrease", "v./n. 减少，降低", "Unit 2", "Lesson 1", "增加与减少"),
  w("reduce", "v. 减少，降低；缩小", "Unit 2", "Lesson 1", "增加与减少"),
  w("expand", "v. 扩大，扩展；膨胀", "Unit 2", "Lesson 1", "增加与减少"),
  w("shrink", "v. 收缩，缩小；减少", "Unit 2", "Lesson 1", "增加与减少"),
  w("environment", "n. 环境；周围状况", "Unit 2", "Lesson 1", "环境 相关"),
  w("pollution", "n. 污染", "Unit 2", "Lesson 1", "环境 相关"),
  w("resource", "n. 资源；财力", "Unit 2", "Lesson 1", "环境 相关"),
  w("protect", "v. 保护，防护", "Unit 2", "Lesson 1", "环境 相关"),
  w("climate", "n. 气候；风气", "Unit 2", "Lesson 1", "环境 相关"),
];
