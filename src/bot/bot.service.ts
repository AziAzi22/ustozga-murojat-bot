import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Bot, BotDocument } from "src/schema/bot.schema";
import { Model } from "mongoose";
import TelegramBot from "node-telegram-bot-api";

@Injectable()
export class BotService {
  private bot: TelegramBot;

  private readonly teacherId: number = Number(process.env.TEACHER_ID as string);

  constructor(@InjectModel(Bot.name) private botModel: Model<BotDocument>) {
    this.bot = new TelegramBot(process.env.BOT_TOKEN as string, {
      polling: true,
    });

    // commands

    this.bot.setMyCommands([
      {
        command: "/start",
        description: "register for the bot",
      },
      {
        command: "/commands",
        description: "list of commands",
      },
    ]);

    // start

    this.bot.onText(/\/start/, async (msg) => {
      const chatId: number = Number(msg.from?.id as number);

      if (chatId === this.teacherId) {
        this.bot.sendMessage(chatId, "you are a teacher");
      }

      const foundedUser = await this.botModel.findOne({ chatId });

      if (!foundedUser) {
        await this.botModel.create({
          username: msg.from?.first_name || (msg.from?.last_name as string),
          chatId,
        });

        this.bot.sendMessage(chatId, "you can use the bot");

        return this.bot.sendMessage(
          this.teacherId,
          ("new user registered: " +
            (msg.from?.first_name || msg.from?.last_name)) as string,
        );
      }

      return this.bot.sendMessage(chatId, "you are already registered");
    });

    ///

    // message

    this.bot.on("message", async (msg) => {
      const chatId: number = Number(msg.from?.id as number);

      const foundedUser = await this.botModel.findOne({ chatId });

      if (!foundedUser) {
        this.bot.sendMessage(
          chatId,
          "you need to register first, please use /start command",
        );

        return;
      }

      if (msg.text === "/commands") {
        this.bot.sendMessage(chatId, "commands", {
          reply_markup: {
            keyboard: [
              [
                {
                  text: "photo",
                },

                {
                  text: "video",
                },
              ],

              [
                {
                  text: "Poll",
                  request_poll: {
                    type: "quiz",
                  },
                },

                {
                  text: "Poll",
                  request_poll: {
                    type: "regular",
                  },
                },
              ],

              [
                {
                  text: "contact",
                  request_contact: true,
                },

                {
                  text: "location",
                  request_location: true,
                },
              ],
              [
                {
                  text: "payment",
                },
              ],
            ],
            resize_keyboard: true,
            one_time_keyboard: true,
          },
        });
      }

      // payment

      if (msg.text === "payment") {
        this.bot.sendInvoice(
          chatId,
          "donat",
          "donat for teacher",
          "payload_2244",
          process.env.PAYMENT_TOKEN as string,
          "UZS",
          [
            {
              label: "holis kibrsiz donat holol",
              amount: 1000000,
            },

            {
              label: "holis 2",
              amount: 2000000,
            },

            {
              label: "choychaqa",
              amount: 90000000,
            },
          ],
          {
            need_name: true,
            need_email: true,
            // need_phone_number: true,
            // need_shipping_address: true,
            // is_flexible: true,
          },
        );
      }

      this.bot.on("pre_checkout_query", (query) => {
        const queryId = query.id;

        this.bot
          .answerPreCheckoutQuery(queryId, true)
          .then(() => console.log("Successfully"))
          .catch((err) => {
            console.log(err.message);
          });
      });

      this.bot.on("successful_payment", (msg) => {
        const chatId = Number(msg.from?.id as number);
        const paymentDetails = msg.successful_payment;

        this.bot.sendMessage(
          chatId,
          "Payment completed! Thank you for your support!",
        );
      });

      // contact

      if (msg.contact) {
        this.bot.sendMessage(
          this.teacherId,
          `${chatId}-${foundedUser.username}`,
        );
        this.bot.sendContact(
          this.teacherId,
          `${msg.contact.phone_number}`,
          `${(msg.from?.first_name as string) || (msg.from?.last_name as string)}`,
        );
      }

      // location

      if (msg.location) {
        this.bot.sendMessage(
          this.teacherId,
          `${chatId}-${foundedUser.username}`,
        );
        this.bot.sendLocation(
          this.teacherId,
          msg.location?.latitude,
          msg.location?.longitude,
        );
      }

      // send photo

      if (msg.photo && chatId === this.teacherId) {
        this.bot.sendPhoto(
          this.teacherId,
          `stdent:${msg.from?.first_name || msg.from?.last_name}${msg.photo[0].file_id}`,
        );
      } else {
        if (chatId === this.teacherId && msg.reply_to_message && msg.photo) {
          const studentId: number = parseInt(
            msg.reply_to_message.text?.split("-")[0] as string,
          );

          this.bot.sendPhoto(studentId, msg.photo[0].file_id as string);
        }
      }

      //  send video

      if (msg.video && chatId === this.teacherId) {
        this.bot.sendVideo(
          this.teacherId,
          `stdent:${msg.from?.first_name || msg.from?.last_name}${msg.video.file_id}`,
        );
      } else {
        if (chatId === this.teacherId && msg.reply_to_message && msg.video) {
          const studentId: number = parseInt(
            msg.reply_to_message.text?.split("-")[0] as string,
          );

          this.bot.sendVideo(studentId, msg.video.file_id as string);
        }
      }

      // send video note

      if (msg.video_note && chatId === this.teacherId) {
        this.bot.sendVideoNote(
          this.teacherId,
          `stdent:${msg.from?.first_name || msg.from?.last_name}${msg.video_note.file_id}`,
        );
      } else {
        if (
          chatId === this.teacherId &&
          msg.reply_to_message &&
          msg.video_note
        ) {
          const studentId: number = parseInt(
            msg.reply_to_message.text?.split("-")[0] as string,
          );

          this.bot.sendVideoNote(studentId, msg.video_note.file_id as string);
        }
      }

      // send document

      if (msg.document && chatId === this.teacherId) {
        this.bot.sendDocument(
          this.teacherId,
          `stdent:${msg.from?.first_name || msg.from?.last_name}${msg.document.file_id}`,
        );
      } else {
        if (chatId === this.teacherId && msg.reply_to_message && msg.document) {
          const studentId: number = parseInt(
            msg.reply_to_message.text?.split("-")[0] as string,
          );

          this.bot.sendDocument(studentId, msg.document.file_id as string);
        }
      }

      // send audio

      if (msg.audio && chatId === this.teacherId) {
        this.bot.sendAudio(
          this.teacherId,
          `stdent:${msg.from?.first_name || msg.from?.last_name}${msg.audio.file_id}`,
        );
      } else {
        if (chatId === this.teacherId && msg.reply_to_message && msg.audio) {
          const studentId: number = parseInt(
            msg.reply_to_message.text?.split("-")[0] as string,
          );

          this.bot.sendAudio(studentId, msg.audio.file_id as string);
        }
      }

      // send voice

      if (msg.voice && chatId === this.teacherId) {
        this.bot.sendVoice(
          this.teacherId,
          `stdent:${msg.from?.first_name || msg.from?.last_name}${msg.voice.file_id}`,
        );
      } else {
        if (chatId === this.teacherId && msg.reply_to_message && msg.voice) {
          const studentId: number = parseInt(
            msg.reply_to_message.text?.split("-")[0] as string,
          );

          this.bot.sendVoice(studentId, msg.voice.file_id as string);
        }
      }

      // send animation

      if (msg.animation && chatId === this.teacherId) {
        this.bot.sendAnimation(
          this.teacherId,
          `stdent:${msg.from?.first_name || msg.from?.last_name}${msg.animation.file_id}`,
        );
      } else {
        if (
          chatId === this.teacherId &&
          msg.reply_to_message &&
          msg.animation
        ) {
          const studentId: number = parseInt(
            msg.reply_to_message.text?.split("-")[0] as string,
          );

          this.bot.sendAnimation(studentId, msg.animation.file_id as string);
        }
      }

      // send sticker

      if (msg.sticker && chatId === this.teacherId) {
        this.bot.sendSticker(
          this.teacherId,
          `stdent:${msg.from?.first_name || msg.from?.last_name}${msg.sticker.file_id}`,
        );
      } else {
        if (chatId === this.teacherId && msg.reply_to_message && msg.sticker) {
          const studentId: number = parseInt(
            msg.reply_to_message.text?.split("-")[0] as string,
          );

          this.bot.sendSticker(studentId, msg.sticker.file_id as string);
        }
      }

      //////////////////

      if (msg.text && !["/start", "/commands"].includes(msg.text)) {
        //

        // ustozga murojat

        if (chatId !== this.teacherId) {
          this.bot.sendMessage(
            this.teacherId,
            `${chatId}-${foundedUser.username}: ${msg.text}`,
          );
        }

        // studentga  murojat

        if (chatId === this.teacherId && msg.reply_to_message) {
          const studentId: number = parseInt(
            msg.reply_to_message.text?.split("-")[0] as string,
          );
          this.bot.sendMessage(studentId, `${msg.text}`);
        }

        // photo

        if (msg.text === "photo") {
          this.bot.sendPhoto(
            chatId,
            "https://cdn.dribbble.com/userupload/13167768/file/original-08e29755d8f12fdb9ef53d5b88bfeef0.jpg?resize=1504x1128&vertical=center",
            {
              parse_mode: "HTML",
              caption: "<b> this is a photo </b>",
              has_spoiler: true,
              reply_markup: {
                inline_keyboard: [
                  [
                    {
                      text: "buy now",
                      callback_data: "unique",
                    },
                  ],
                ],
              },
            },
          );
        }
      }
    });
  }
}
