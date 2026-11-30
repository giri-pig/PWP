// 참여자 동그란 아바타(이름 첫 글자). 색은 참여 순서대로 돌려쓴다.
const COLORS = ['#f07867', '#6999ed', '#4fb090', '#f5b83d', '#8f7ae0', '#e784b5', '#f59a45']

const avatarColor = (index: number) => COLORS[index % COLORS.length]

interface Props {
  name: string
  index: number
  size?: number
}

export default function Avatar({ name, index, size = 38 }: Props) {
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, background: avatarColor(index), fontSize: size * 0.42 }}
    >
      {name.slice(0, 1)}
    </span>
  )
}
