import PinballLottery from './PinballLottery.jsx';

/**
 * 메인 애플리케이션 컴포넌트입니다.
 * PinballLottery 컴포넌트를 가져와 렌더링합니다.
 */
function App() {
    return (
        // Tailwind CSS 클래스를 사용하여 배경색을 짙은 회색(bg-gray-900)으로 설정하고
        // PinballLottery 컴포넌트를 화면 중앙에 배치합니다.
        <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center py-8">
            <PinballLottery />
        </div>
    );
}

export default App;
