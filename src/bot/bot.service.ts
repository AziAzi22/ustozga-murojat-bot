import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Bot, BotDocument } from "src/schema/bot.schema";
import { Model } from "mongoose";
import TelegramBot from "node-telegram-bot-api";
import { text } from "stream/consumers";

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
            ],
            resize_keyboard: true,
            one_time_keyboard: true,
          },
        });
      }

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
