import { vkApi } from "./vk.service";

vkApi.listen(Number(process.env.PORT || 3001));
