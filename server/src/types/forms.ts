import { ObjectId } from "mongodb";

export interface Form {
  _id: ObjectId;
  name: string;
  description: string;
  addedAt: Date;
  addedBy: string;
  form: unknown;
}
