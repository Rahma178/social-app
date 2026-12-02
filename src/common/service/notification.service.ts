import { App, cert, initializeApp } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { FIREBASE_SERVICE_ACCOUNT_PATH } from "../../config/config.service";

class NotificationService {

  private client: App

  constructor() {
    const serviceAccountPath = resolve(FIREBASE_SERVICE_ACCOUNT_PATH);

    this.client = initializeApp({
      credential: cert(
        JSON.parse(readFileSync(serviceAccountPath, "utf-8"))
      )
    });
  }

  async sendNotification({ token, data }: { token: string, data: { title: string, body: string } }) {
    return await getMessaging(this.client).send({
      token,
      data
    })
  }


  async sendNotifications({ tokens, data }: { tokens: string[], data: { title: string, body: string } }) {
    return await getMessaging(this.client).sendEachForMulticast({
      tokens,
      data
    })
  }

}

export default new NotificationService()