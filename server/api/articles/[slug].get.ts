import { getRouterParam } from 'h3'
import { getPublicArticle } from '../../utils/articles'

export default defineEventHandler((event) => getPublicArticle(getRouterParam(event, 'slug', { decode: true }) ?? ''))
