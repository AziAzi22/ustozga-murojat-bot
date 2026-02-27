import { Module } from "@nestjs/common";
import { BotService } from "./bot.service";
import { MongooseModule } from "@nestjs/mongoose";
import { Bot, BotSchema } from "src/schema/bot.schema";
import { ConfigModule } from "@nestjs/config";

@Module({
  imports: [MongooseModule.forFeature([{ name: Bot.name, schema: BotSchema }])],
  providers: [BotService],
})
export class BotModule {}
